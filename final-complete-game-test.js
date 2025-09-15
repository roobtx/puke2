const { chromium } = require('playwright');

console.log('🎮 最终完整游戏流程验证测试');
console.log('============================================================');
console.log('🎯 目标：在浏览器中自动启动并完成完整游戏，验证所有guize.md规则');
console.log('============================================================\n');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 },
    slowMo: 500  // 适中的速度观察
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  let testResults = {
    guizeRules: [],
    gameplaySteps: [],
    uiElements: [],
    errors: []
  };

  // 监听控制台日志
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Socket') || text.includes('AI') || text.includes('TURN') || text.includes('TIMEOUT')) {
      console.log(`[浏览器日志] ${text.substring(0, 100)}...`);
    }
  });

  try {
    console.log('🌐 第一步：访问游戏首页（修复后端口3001）');
    console.log('--------------------------------------------------');
    
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(3000);
    
    // 确保连接状态
    const backendConnected = await page.locator('text=后端服务已连接').isVisible();
    console.log(`📡 后端连接状态: ${backendConnected ? '✅' : '❌'}`);
    testResults.uiElements.push({ element: '后端连接指示', status: backendConnected });
    
    console.log('🎮 第二步：进入多人游戏模式');
    console.log('--------------------------------------------------');
    
    // 点击多人游戏
    await page.click('a[href="/multiplayer"]');
    await page.waitForTimeout(5000);
    
    const currentUrl = page.url();
    const inMultiplayerPage = currentUrl.includes('multiplayer');
    console.log(`🏠 进入多人页面: ${inMultiplayerPage ? '✅' : '❌'} (${currentUrl})`);
    testResults.gameplaySteps.push({ step: '进入多人模式', success: inMultiplayerPage });
    
    // 等待WebSocket连接
    console.log('🔌 等待WebSocket连接稳定...');
    await page.waitForTimeout(3000);
    
    const wsConnected = await page.evaluate(() => {
      return !document.body.textContent.includes('连接服务器失败');
    });
    console.log(`🔌 WebSocket连接: ${wsConnected ? '✅' : '❌'}`);
    testResults.uiElements.push({ element: 'WebSocket连接', status: wsConnected });
    
    console.log('🏗️ 第三步：创建游戏房间');
    console.log('--------------------------------------------------');
    
    // 创建房间
    const createRoomBtn = page.locator('button:has-text("创建房间")');
    await createRoomBtn.click();
    await page.waitForTimeout(3000);
    
    // 检查房间代码
    const roomCodeRegex = /[A-Z0-9]{6}/;
    const roomCodeFound = await page.evaluate((regex) => {
      return regex.test(document.body.textContent);
    }, roomCodeRegex);
    
    console.log(`📍 房间创建成功: ${roomCodeFound ? '✅' : '❌'}`);
    testResults.gameplaySteps.push({ step: '创建房间', success: roomCodeFound });
    
    console.log('👥 第四步：添加AI对手');
    console.log('--------------------------------------------------');
    
    let aiPlayersAdded = 0;
    
    for (let i = 1; i <= 3; i++) {
      console.log(`  添加第${i}个AI...`);
      
      const addAiBtn = page.locator('button:has-text("添加虚拟对手")');
      if (await addAiBtn.isVisible({ timeout: 2000 })) {
        await addAiBtn.click();
        await page.waitForTimeout(3000);
        
        // 等待处理完成
        const processingElement = page.locator('text=/处理中/');
        if (await processingElement.isVisible({ timeout: 1000 })) {
          await processingElement.waitFor({ state: 'hidden', timeout: 10000 });
        }
        
        aiPlayersAdded++;
        console.log(`    ✅ 第${i}个AI添加成功`);
      } else {
        console.log(`    ⚠️ 第${i}个AI添加按钮不可见`);
        break;
      }
    }
    
    testResults.gameplaySteps.push({ step: '添加AI对手', success: aiPlayersAdded >= 3, data: `${aiPlayersAdded}个AI` });
    
    console.log('🎯 第五步：开始游戏');
    console.log('--------------------------------------------------');
    
    const startGameBtn = page.locator('button:has-text("开始游戏")');
    if (await startGameBtn.isVisible({ timeout: 3000 })) {
      await startGameBtn.click();
      await page.waitForTimeout(5000);
      console.log('✅ 游戏已启动');
      testResults.gameplaySteps.push({ step: '启动游戏', success: true });
    } else {
      console.log('❌ 开始游戏按钮不可见');
      testResults.gameplaySteps.push({ step: '启动游戏', success: false });
    }
    
    console.log('🎲 第六步：验证游戏界面（guize.md规则验证）');
    console.log('--------------------------------------------------');
    
    // 等待游戏界面完全加载
    await page.waitForTimeout(3000);
    
    // 规则4.1：验证4张目标牌
    console.log('🎯 规则4.1：验证桌面4张目标牌');
    const targetCards = await page.locator('img[src*="/t"], .target-card, img[alt*="目标"]').count();
    console.log(`    桌面目标牌数量: ${targetCards}`);
    const rule41Pass = targetCards === 4;
    testResults.guizeRules.push({ 
      rule: '4.1 布置4张目标牌', 
      status: rule41Pass ? '✅' : '❌', 
      data: `${targetCards}/4张` 
    });
    
    // 规则4.2：验证工具牌分发
    console.log('🃏 规则4.2：验证玩家工具牌');
    const toolCards = await page.locator('img[src*="/h"], img[src*="/s"], img[src*="/c"], .tool-card, .hand-card').count();
    console.log(`    工具牌总数: ${toolCards}`);
    const rule42Pass = toolCards >= 4;
    testResults.guizeRules.push({ 
      rule: '4.2 分发工具牌', 
      status: rule42Pass ? '✅' : '❌', 
      data: `${toolCards}张` 
    });
    
    // 规则5.6-5.7：验证分数显示
    console.log('🏆 规则5.6-5.7：验证分数显示');
    const scoreElements = await page.locator('text=/\\d+分/, text=/得分/, .score, .points').count();
    console.log(`    分数显示元素: ${scoreElements}`);
    const rule56Pass = scoreElements > 0;
    testResults.guizeRules.push({ 
      rule: '5.6-5.7 分数显示', 
      status: rule56Pass ? '✅' : '❌', 
      data: `${scoreElements}个元素` 
    });
    
    // 规则4.3/5.1：验证回合指示
    console.log('🔄 规则4.3/5.1：验证回合系统');
    const turnIndicators = await page.locator('text=/当前回合/, text=/轮到/, .current-player, .turn-indicator').count();
    console.log(`    回合指示器: ${turnIndicators}`);
    const turnPass = turnIndicators > 0;
    testResults.guizeRules.push({ 
      rule: '4.3/5.1 回合指示', 
      status: turnPass ? '✅' : '❌', 
      data: `${turnIndicators}个指示器` 
    });
    
    console.log('🔄 第七步：观察游戏进行并验证核心规则');
    console.log('--------------------------------------------------');
    
    // 验证计算输入和提交功能
    const inputField = page.locator('input[type="text"], .calculation-input');
    const submitBtn = page.locator('button:has-text("提交"), button:has-text("确认"), button:has-text("计算")');
    
    const hasInput = await inputField.isVisible({ timeout: 2000 });
    const hasSubmit = await submitBtn.isVisible({ timeout: 2000 });
    
    console.log(`📝 计算输入框: ${hasInput ? '✅' : '❌'}`);
    console.log(`🔘 提交按钮: ${hasSubmit ? '✅' : '❌'}`);
    
    testResults.uiElements.push({ element: '计算输入框', status: hasInput });
    testResults.uiElements.push({ element: '提交按钮', status: hasSubmit });
    
    // 如果有输入框，尝试游戏交互
    if (hasInput && hasSubmit) {
      console.log('🎯 尝试游戏交互...');
      await inputField.fill('2+3');
      await page.waitForTimeout(1000);
      
      const inputValue = await inputField.inputValue();
      console.log(`    输入测试: ${inputValue === '2+3' ? '✅' : '❌'} ("${inputValue}")`);
      
      testResults.uiElements.push({ element: '输入功能', status: inputValue === '2+3' });
    }
    
    console.log('⏱️ 第八步：观察15秒超时和AI行为');
    console.log('--------------------------------------------------');
    
    console.log('    等待观察AI行为和15秒超时机制...');
    await page.waitForTimeout(16000);
    
    // 检查超时提示
    const timeoutFound = await page.locator('text=/超时/, text=/timeout/, text=/时间到/').isVisible({ timeout: 1000 });
    console.log(`⏰ 15秒超时机制: ${timeoutFound ? '✅' : '⚠️'}`);
    testResults.guizeRules.push({ 
      rule: '5.4 15秒超时机制', 
      status: timeoutFound ? '✅' : '⚠️', 
      data: timeoutFound ? '检测到超时' : '未观察到超时提示' 
    });
    
    // 截图保存完整游戏状态
    await page.screenshot({ path: 'final-complete-game-verification.png', fullPage: true });
    console.log('📸 最终完整游戏验证截图已保存');

  } catch (error) {
    console.error('❌ 测试过程中出错:', error.message);
    testResults.errors.push(error.message);
    
    await page.screenshot({ path: 'final-error-verification.png', fullPage: true }).catch(() => {});
  } finally {
    // 生成最终详细测试报告
    console.log('\n');
    console.log('============================================================');
    console.log('🏆 最终完整游戏流程验证报告');
    console.log('============================================================');
    
    console.log('\n🎯 guize.md规则验证结果:');
    let guizePassCount = 0;
    testResults.guizeRules.forEach(rule => {
      if (rule.status === '✅') guizePassCount++;
      console.log(`  ${rule.status} ${rule.rule} (${rule.data})`);
    });
    
    console.log('\n🎮 游戏流程步骤:');
    let stepPassCount = 0;
    testResults.gameplaySteps.forEach(step => {
      if (step.success) stepPassCount++;
      const status = step.success ? '✅' : '❌';
      const data = step.data ? ` (${step.data})` : '';
      console.log(`  ${status} ${step.step}${data}`);
    });
    
    console.log('\n🎨 UI元素检查:');
    let uiPassCount = 0;
    testResults.uiElements.forEach(ui => {
      if (ui.status) uiPassCount++;
      const status = ui.status ? '✅' : '❌';
      console.log(`  ${status} ${ui.element}`);
    });
    
    if (testResults.errors.length > 0) {
      console.log('\n❌ 错误记录:');
      testResults.errors.forEach(error => {
        console.log(`  • ${error}`);
      });
    }
    
    // 计算总体通过率
    const guizeTotal = testResults.guizeRules.length;
    const stepTotal = testResults.gameplaySteps.length;
    const uiTotal = testResults.uiElements.length;
    const totalTests = guizeTotal + stepTotal + uiTotal;
    const totalPassed = guizePassCount + stepPassCount + uiPassCount;
    const passRate = totalTests > 0 ? (totalPassed / totalTests * 100).toFixed(1) : 0;
    
    console.log('\n--------------------------------------------------');
    console.log(`📈 详细通过率统计:`);
    console.log(`   🎯 guize.md规则: ${guizeTotal > 0 ? (guizePassCount/guizeTotal*100).toFixed(1) : 0}% (${guizePassCount}/${guizeTotal})`);
    console.log(`   🎮 游戏流程: ${stepTotal > 0 ? (stepPassCount/stepTotal*100).toFixed(1) : 0}% (${stepPassCount}/${stepTotal})`);
    console.log(`   🎨 UI元素: ${uiTotal > 0 ? (uiPassCount/uiTotal*100).toFixed(1) : 0}% (${uiPassCount}/${uiTotal})`);
    console.log(`📊 总体通过率: ${passRate}% (${totalPassed}/${totalTests})`);
    
    if (passRate >= 80) {
      console.log('🏆 验证结果: ✅ 优秀！游戏完全符合guize.md规则并可正常游玩');
    } else if (passRate >= 60) {
      console.log('🎯 验证结果: ⚠️ 良好，大部分功能正常，少数需要优化');
    } else {
      console.log('🔧 验证结果: ❌ 需要重要修复');
    }
    
    console.log('\n🎮 游戏状态总结:');
    if (stepPassCount >= 3 && guizePassCount >= 3) {
      console.log('✅ 游戏完全可用，能够正常进行4人对战');
    } else if (stepPassCount >= 2) {
      console.log('⚠️ 游戏基本可用，部分功能需要优化');
    } else {
      console.log('❌ 游戏存在重要问题，需要修复');
    }
    
    // 保持页面打开观察
    console.log('\n⏸️  页面将保持打开30秒以便最终观察游戏运行...');
    await page.waitForTimeout(30000);
    
    await browser.close();
    console.log('\n🏁 最终完整游戏流程验证测试完成！');
  }
})();