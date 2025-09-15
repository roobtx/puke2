const { chromium } = require('playwright');

console.log('📱 手机端完整游戏流程验证测试');
console.log('============================================================');
console.log('🎯 使用标准手机分辨率(475x950)验证guize.md规则');
console.log('============================================================\n');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 },  // 标准手机竖屏分辨率
    slowMo: 800
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'  // 手机UA
  });
  
  const page = await context.newPage();
  
  let testResults = {
    guizeRules: [],
    gameplaySteps: [],
    uiElements: [],
    errors: [],
    mobileSpecific: []
  };

  // 监听游戏相关日志
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('Socket') || text.includes('AI') || text.includes('房间') || text.includes('游戏')) {
      console.log(`[手机浏览器] ${text.substring(0, 80)}...`);
    }
  });

  try {
    console.log('📱 第一步：访问手机端游戏首页');
    console.log('--------------------------------------------------');
    
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(4000);
    
    // 手机端连接状态验证
    const backendConnected = await page.locator('text=后端服务已连接').isVisible();
    console.log(`📡 手机端后端连接: ${backendConnected ? '✅' : '❌'}`);
    testResults.uiElements.push({ element: '手机端后端连接', status: backendConnected });
    
    // 检查手机端布局
    const mobileLayout = await page.evaluate(() => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isMobile = width < 768;
      return { width, height, isMobile };
    });
    
    console.log(`📐 视口尺寸: ${mobileLayout.width}x${mobileLayout.height}`);
    console.log(`📱 移动端检测: ${mobileLayout.isMobile ? '✅' : '❌'}`);
    testResults.mobileSpecific.push({ check: '移动端视口', status: mobileLayout.isMobile });
    
    console.log('🎮 第二步：手机端进入多人游戏');
    console.log('--------------------------------------------------');
    
    // 在手机端点击多人游戏
    const multiplayerLink = page.locator('a[href="/multiplayer"]');
    await multiplayerLink.click();
    await page.waitForTimeout(5000);
    
    const currentUrl = page.url();
    const inMultiplayerPage = currentUrl.includes('multiplayer');
    console.log(`🏠 手机端多人页面: ${inMultiplayerPage ? '✅' : '❌'}`);
    testResults.gameplaySteps.push({ step: '手机端进入多人模式', success: inMultiplayerPage });
    
    // 等待WebSocket连接
    await page.waitForTimeout(3000);
    const wsConnected = await page.evaluate(() => {
      return !document.body.textContent.includes('连接服务器失败');
    });
    console.log(`🔌 手机端WebSocket: ${wsConnected ? '✅' : '❌'}`);
    testResults.uiElements.push({ element: '手机端WebSocket连接', status: wsConnected });
    
    console.log('🏗️ 第三步：手机端创建房间');
    console.log('--------------------------------------------------');
    
    // 手机端创建房间
    const createRoomBtn = page.locator('button:has-text("创建房间")');
    if (await createRoomBtn.isVisible({ timeout: 3000 })) {
      await createRoomBtn.click();
      await page.waitForTimeout(4000);
      
      const roomCreated = await page.evaluate(() => {
        return /[A-Z0-9]{6}/.test(document.body.textContent);
      });
      
      console.log(`📍 手机端房间创建: ${roomCreated ? '✅' : '❌'}`);
      testResults.gameplaySteps.push({ step: '手机端创建房间', success: roomCreated });
      
      if (roomCreated) {
        // 提取房间代码
        const roomCode = await page.evaluate(() => {
          const match = document.body.textContent.match(/[A-Z0-9]{6}/);
          return match ? match[0] : null;
        });
        console.log(`    房间代码: ${roomCode}`);
      }
    } else {
      console.log('❌ 手机端创建房间按钮不可见');
      testResults.gameplaySteps.push({ step: '手机端创建房间', success: false });
    }
    
    console.log('👥 第四步：手机端添加AI对手');
    console.log('--------------------------------------------------');
    
    // 在手机端查找并点击AI添加按钮
    let aiPlayersAdded = 0;
    
    // 检查页面内容
    const pageContent = await page.textContent('body');
    console.log('🔍 页面内容分析:');
    console.log(`  包含"添加虚拟对手": ${pageContent.includes('添加虚拟对手')}`);
    console.log(`  包含"添加AI": ${pageContent.includes('添加AI')}`);
    console.log(`  包含"虚拟": ${pageContent.includes('虚拟')}`);
    
    // 寻找所有可能的AI按钮
    const allButtons = await page.locator('button').all();
    console.log(`  页面按钮总数: ${allButtons.length}`);
    
    for (let i = 0; i < allButtons.length; i++) {
      const buttonText = await allButtons[i].textContent().catch(() => '');
      if (buttonText.includes('添加') && (buttonText.includes('虚拟') || buttonText.includes('AI'))) {
        console.log(`    找到AI按钮 ${i+1}: "${buttonText}"`);
        
        try {
          await allButtons[i].click();
          await page.waitForTimeout(3000);
          aiPlayersAdded++;
          console.log(`    ✅ AI ${aiPlayersAdded} 添加成功`);
          
          if (aiPlayersAdded >= 3) break;  // 最多添加3个AI
        } catch (e) {
          console.log(`    ❌ AI按钮点击失败: ${e.message}`);
        }
      }
    }
    
    console.log(`👥 手机端AI添加结果: ${aiPlayersAdded}/3`);
    testResults.gameplaySteps.push({ 
      step: '手机端添加AI', 
      success: aiPlayersAdded >= 1, 
      data: `${aiPlayersAdded}个AI` 
    });
    
    console.log('🎯 第五步：手机端启动游戏');
    console.log('--------------------------------------------------');
    
    // 查找开始游戏按钮
    const allButtonsForStart = await page.locator('button').all();
    let gameStarted = false;
    
    for (const button of allButtonsForStart) {
      const buttonText = await button.textContent().catch(() => '');
      if (buttonText.includes('开始游戏') || buttonText.includes('开始对战')) {
        console.log(`  找到开始游戏按钮: "${buttonText}"`);
        try {
          await button.click();
          await page.waitForTimeout(6000);
          gameStarted = true;
          console.log('✅ 手机端游戏已启动');
          break;
        } catch (e) {
          console.log(`❌ 开始游戏按钮点击失败: ${e.message}`);
        }
      }
    }
    
    testResults.gameplaySteps.push({ step: '手机端启动游戏', success: gameStarted });
    
    console.log('🎲 第六步：手机端游戏界面验证（guize.md规则）');
    console.log('--------------------------------------------------');
    
    // 等待游戏界面加载
    await page.waitForTimeout(3000);
    
    // 手机端游戏元素检查
    const gameElements = await page.evaluate(() => {
      const content = document.body.textContent;
      const images = document.querySelectorAll('img').length;
      const inputs = document.querySelectorAll('input').length;
      const buttons = document.querySelectorAll('button').length;
      
      return {
        content: content.substring(0, 1000),
        imageCount: images,
        inputCount: inputs,
        buttonCount: buttons,
        hasTargetCards: content.includes('目标') || content.includes('桌面'),
        hasToolCards: content.includes('工具') || content.includes('手牌'),
        hasScore: content.includes('分数') || content.includes('得分'),
        hasRoundInfo: content.includes('回合') || content.includes('轮到')
      };
    });
    
    console.log('📊 手机端游戏界面元素:');
    console.log(`    图片数量: ${gameElements.imageCount}`);
    console.log(`    输入框数量: ${gameElements.inputCount}`);
    console.log(`    按钮数量: ${gameElements.buttonCount}`);
    
    // guize.md规则验证
    console.log('\n🎯 guize.md规则验证:');
    
    // 规则4.1：4张目标牌
    const targetCardImages = await page.locator('img[src*="/t"]').count();
    console.log(`    4.1 目标牌检测: ${targetCardImages} 张图片`);
    testResults.guizeRules.push({
      rule: '4.1 布置4张目标牌',
      status: targetCardImages >= 4 ? '✅' : gameElements.hasTargetCards ? '⚠️' : '❌',
      data: `${targetCardImages}张图片，文本提及: ${gameElements.hasTargetCards}`
    });
    
    // 规则4.2：工具牌分发
    const toolCardImages = await page.locator('img[src*="/h"], img[src*="/s"], img[src*="/c"]').count();
    console.log(`    4.2 工具牌检测: ${toolCardImages} 张图片`);
    testResults.guizeRules.push({
      rule: '4.2 分发工具牌',
      status: toolCardImages >= 4 ? '✅' : gameElements.hasToolCards ? '⚠️' : '❌',
      data: `${toolCardImages}张图片，文本提及: ${gameElements.hasToolCards}`
    });
    
    // 规则5.6-5.7：分数显示
    console.log(`    5.6-5.7 分数显示: ${gameElements.hasScore}`);
    testResults.guizeRules.push({
      rule: '5.6-5.7 分数显示',
      status: gameElements.hasScore ? '✅' : '❌',
      data: `文本检测: ${gameElements.hasScore}`
    });
    
    // 规则4.3/5.1：回合指示
    console.log(`    4.3/5.1 回合指示: ${gameElements.hasRoundInfo}`);
    testResults.guizeRules.push({
      rule: '4.3/5.1 回合指示',
      status: gameElements.hasRoundInfo ? '✅' : '❌',
      data: `文本检测: ${gameElements.hasRoundInfo}`
    });
    
    console.log('🔄 第七步：手机端游戏交互验证');
    console.log('--------------------------------------------------');
    
    // 验证输入和提交功能
    if (gameElements.inputCount > 0) {
      const inputField = page.locator('input').first();
      const hasInput = await inputField.isVisible({ timeout: 2000 });
      
      if (hasInput) {
        await inputField.fill('2+3');
        await page.waitForTimeout(1000);
        const inputValue = await inputField.inputValue();
        console.log(`    输入测试: ${inputValue === '2+3' ? '✅' : '❌'} (值: "${inputValue}")`);
        testResults.uiElements.push({ element: '手机端输入功能', status: inputValue === '2+3' });
      }
    }
    
    // 检查提交按钮
    const submitButtons = await page.locator('button:has-text("提交"), button:has-text("确认"), button:has-text("计算")').count();
    console.log(`    提交按钮: ${submitButtons > 0 ? '✅' : '❌'} (${submitButtons}个)`);
    testResults.uiElements.push({ element: '手机端提交按钮', status: submitButtons > 0 });
    
    console.log('⏱️ 第八步：观察手机端游戏运行');
    console.log('--------------------------------------------------');
    
    console.log('    等待15秒观察手机端游戏运行状态...');
    await page.waitForTimeout(15000);
    
    // 检查超时机制
    const finalContent = await page.textContent('body');
    const hasTimeout = finalContent.includes('超时') || finalContent.includes('时间到');
    console.log(`    超时机制: ${hasTimeout ? '✅' : '⚠️'}`);
    testResults.guizeRules.push({
      rule: '5.4 15秒超时机制',
      status: hasTimeout ? '✅' : '⚠️',
      data: `超时文本检测: ${hasTimeout}`
    });
    
    // 保存手机端截图
    await page.screenshot({ path: 'mobile-complete-game-verification.png', fullPage: true });
    console.log('📸 手机端完整验证截图已保存');

  } catch (error) {
    console.error('❌ 手机端测试出错:', error.message);
    testResults.errors.push(error.message);
  } finally {
    // 生成手机端测试报告
    console.log('\n');
    console.log('============================================================');
    console.log('📱 手机端完整游戏流程验证报告');
    console.log('============================================================');
    
    console.log('\n📐 移动端适配检查:');
    testResults.mobileSpecific.forEach(check => {
      console.log(`  ${check.status ? '✅' : '❌'} ${check.check}`);
    });
    
    console.log('\n🎯 guize.md规则验证结果:');
    let guizePassCount = 0;
    testResults.guizeRules.forEach(rule => {
      if (rule.status === '✅') guizePassCount++;
      console.log(`  ${rule.status} ${rule.rule} (${rule.data})`);
    });
    
    console.log('\n🎮 手机端游戏流程:');
    let stepPassCount = 0;
    testResults.gameplaySteps.forEach(step => {
      if (step.success) stepPassCount++;
      const status = step.success ? '✅' : '❌';
      const data = step.data ? ` (${step.data})` : '';
      console.log(`  ${status} ${step.step}${data}`);
    });
    
    console.log('\n🎨 手机端UI元素:');
    let uiPassCount = 0;
    testResults.uiElements.forEach(ui => {
      if (ui.status) uiPassCount++;
      console.log(`  ${ui.status ? '✅' : '❌'} ${ui.element}`);
    });
    
    if (testResults.errors.length > 0) {
      console.log('\n❌ 错误记录:');
      testResults.errors.forEach(error => {
        console.log(`  • ${error}`);
      });
    }
    
    // 计算通过率
    const totalTests = testResults.guizeRules.length + testResults.gameplaySteps.length + testResults.uiElements.length;
    const totalPassed = guizePassCount + stepPassCount + uiPassCount;
    const passRate = totalTests > 0 ? (totalPassed / totalTests * 100).toFixed(1) : 0;
    
    console.log('\n--------------------------------------------------');
    console.log(`📊 手机端验证统计:`);
    console.log(`   🎯 guize.md规则: ${testResults.guizeRules.length > 0 ? (guizePassCount/testResults.guizeRules.length*100).toFixed(1) : 0}% (${guizePassCount}/${testResults.guizeRules.length})`);
    console.log(`   🎮 游戏流程: ${testResults.gameplaySteps.length > 0 ? (stepPassCount/testResults.gameplaySteps.length*100).toFixed(1) : 0}% (${stepPassCount}/${testResults.gameplaySteps.length})`);
    console.log(`   🎨 UI元素: ${testResults.uiElements.length > 0 ? (uiPassCount/testResults.uiElements.length*100).toFixed(1) : 0}% (${uiPassCount}/${testResults.uiElements.length})`);
    console.log(`📱 总体通过率: ${passRate}% (${totalPassed}/${totalTests})`);
    
    if (passRate >= 75) {
      console.log('🏆 验证结果: ✅ 手机端游戏运行良好，高度符合guize.md规则');
    } else if (passRate >= 50) {
      console.log('🎯 验证结果: ⚠️ 手机端基本可用，部分功能需要优化');
    } else {
      console.log('🔧 验证结果: ❌ 手机端存在重要问题，需要修复');
    }
    
    console.log('\n📱 手机端游戏状态结论:');
    if (stepPassCount >= 3) {
      console.log('✅ 手机端游戏基本流程正常，支持多人对战');
    } else {
      console.log('❌ 手机端游戏流程存在问题');
    }
    
    console.log('\n⏸️  手机端页面将保持打开30秒以便手动测试...');
    console.log('📱 现在可以在手机视口中手动测试游戏！');
    await page.waitForTimeout(30000);
    
    await browser.close();
    console.log('\n🏁 手机端完整游戏流程验证测试完成！');
  }
})();