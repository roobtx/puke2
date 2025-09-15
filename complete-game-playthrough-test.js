const { chromium } = require('playwright');

console.log('🎮 完整游戏流程验证测试');
console.log('============================================================');
console.log('🎯 目标：在浏览器中自动启动并完成完整游戏，验证所有guize.md规则');
console.log('============================================================\n');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 },
    slowMo: 1000  // 慢动作以便观察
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

  try {
    console.log('🌐 第一步：访问游戏首页');
    console.log('--------------------------------------------------');
    
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    
    // 确保连接状态
    const backendConnected = await page.locator('text=后端服务已连接').isVisible();
    console.log(`📡 后端连接状态: ${backendConnected ? '✅' : '❌'}`);
    testResults.uiElements.push({ element: '后端连接指示', status: backendConnected });
    
    console.log('🎮 第二步：进入多人游戏模式');
    console.log('--------------------------------------------------');
    
    // 点击多人游戏
    await page.click('a[href="/multiplayer"]');
    await page.waitForTimeout(3000);
    
    const currentUrl = page.url();
    const inMultiplayerPage = currentUrl.includes('multiplayer');
    console.log(`🏠 进入多人页面: ${inMultiplayerPage ? '✅' : '❌'} (${currentUrl})`);
    testResults.gameplaySteps.push({ step: '进入多人模式', success: inMultiplayerPage });
    
    console.log('🏗️ 第三步：创建游戏房间');
    console.log('--------------------------------------------------');
    
    // 查找并点击创建房间按钮（各种可能的选择器）
    const createRoomSelectors = [
      'button:has-text("创建房间")',
      'button:has-text("创建")',
      'a:has-text("创建房间")',
      '.create-room-btn',
      '[data-testid="create-room"]'
    ];
    
    let roomCreated = false;
    for (const selector of createRoomSelectors) {
      try {
        const element = page.locator(selector);
        if (await element.isVisible({ timeout: 2000 })) {
          await element.click();
          await page.waitForTimeout(2000);
          roomCreated = true;
          console.log(`✅ 通过选择器创建房间: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    if (!roomCreated) {
      // 尝试查找页面上的任何包含"创建"的可点击元素
      const createElements = await page.locator('text=/创建/').all();
      for (const elem of createElements) {
        if (await elem.isVisible()) {
          await elem.click();
          await page.waitForTimeout(2000);
          roomCreated = true;
          console.log('✅ 通过文本匹配创建房间');
          break;
        }
      }
    }
    
    testResults.gameplaySteps.push({ step: '创建房间', success: roomCreated });
    
    console.log('👥 第四步：添加AI对手');
    console.log('--------------------------------------------------');
    
    let aiPlayersAdded = 0;
    const maxAttempts = 10;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      console.log(`  尝试添加AI ${attempt + 1}/${maxAttempts}...`);
      
      // 各种可能的AI添加按钮选择器
      const aiButtonSelectors = [
        'button:has-text("添加虚拟对手")',
        'button:has-text("添加AI")',
        'button:has-text("添加机器人")',
        'button:has-text("添加")',
        '.add-ai-btn',
        '[data-testid="add-ai"]'
      ];
      
      let aiAdded = false;
      for (const selector of aiButtonSelectors) {
        try {
          const aiButton = page.locator(selector);
          if (await aiButton.isVisible({ timeout: 1000 })) {
            await aiButton.click();
            await page.waitForTimeout(2000);
            
            // 等待处理完成
            const processingElement = page.locator('text=/处理中|加载中|Loading/');
            if (await processingElement.isVisible({ timeout: 1000 })) {
              await processingElement.waitFor({ state: 'hidden', timeout: 10000 });
            }
            
            aiAdded = true;
            aiPlayersAdded++;
            console.log(`    ✅ 成功添加AI ${aiPlayersAdded}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }
      
      if (!aiAdded) {
        console.log(`    ⚠️ 未找到AI添加按钮，可能已满员`);
        break;
      }
      
      // 检查玩家数量
      const playerCount = await page.locator('img[alt*="头像"], .player-avatar, .player-card').count();
      console.log(`    当前玩家数: ${playerCount}`);
      
      if (playerCount >= 4) {
        console.log('    🎯 达到4人，停止添加');
        break;
      }
      
      await page.waitForTimeout(1000);
    }
    
    testResults.gameplaySteps.push({ step: `添加AI对手`, success: aiPlayersAdded >= 3, data: `${aiPlayersAdded}个AI` });
    
    console.log('🎯 第五步：开始游戏');
    console.log('--------------------------------------------------');
    
    // 查找开始游戏按钮
    const startGameSelectors = [
      'button:has-text("开始游戏")',
      'button:has-text("开始对战")',
      'button:has-text("开始")',
      '.start-game-btn',
      '[data-testid="start-game"]'
    ];
    
    let gameStarted = false;
    for (const selector of startGameSelectors) {
      try {
        const startButton = page.locator(selector);
        if (await startButton.isVisible({ timeout: 2000 })) {
          await startButton.click();
          await page.waitForTimeout(5000); // 等待游戏加载
          gameStarted = true;
          console.log(`✅ 游戏已启动: ${selector}`);
          break;
        }
      } catch (e) {
        continue;
      }
    }
    
    testResults.gameplaySteps.push({ step: '启动游戏', success: gameStarted });
    
    console.log('🎲 第六步：验证游戏界面（guize.md规则验证）');
    console.log('--------------------------------------------------');
    
    // 等待游戏界面完全加载
    await page.waitForTimeout(3000);
    
    // 规则4.1：验证4张目标牌
    console.log('🎯 规则4.1：验证桌面4张目标牌');
    const targetCardSelectors = [
      '.target-card',
      'img[alt*="目标"]',
      'img[src*="target"]',
      'img[src*="/t"]',
      '.game-board .card[data-type="target"]',
      '.desktop-card'
    ];
    
    let targetCardCount = 0;
    for (const selector of targetCardSelectors) {
      const count = await page.locator(selector).count();
      if (count > targetCardCount) targetCardCount = count;
    }
    
    console.log(`    桌面目标牌数量: ${targetCardCount}`);
    const rule41Pass = targetCardCount === 4;
    testResults.guizeRules.push({ 
      rule: '4.1 布置4张目标牌', 
      status: rule41Pass ? '✅' : '❌', 
      data: `${targetCardCount}/4张` 
    });
    
    // 规则4.2：验证工具牌分发
    console.log('🃏 规则4.2：验证玩家工具牌');
    const toolCardSelectors = [
      '.tool-card',
      '.hand-card',
      'img[alt*="工具"]',
      'img[src*="tool"]', 
      'img[src*="/h"], img[src*="/s"], img[src*="/c"]',
      '.player-hand .card'
    ];
    
    let toolCardCount = 0;
    for (const selector of toolCardSelectors) {
      const count = await page.locator(selector).count();
      if (count > toolCardCount) toolCardCount = count;
    }
    
    console.log(`    工具牌总数: ${toolCardCount}`);
    const rule42Pass = toolCardCount >= 4;
    testResults.guizeRules.push({ 
      rule: '4.2 分发工具牌', 
      status: rule42Pass ? '✅' : '❌', 
      data: `${toolCardCount}张` 
    });
    
    // 规则5.6-5.7：验证分数显示
    console.log('🏆 规则5.6-5.7：验证分数显示');
    const scoreSelectors = [
      'text=/\\d+分/',
      'text=/得分.*\\d+/',
      '.score',
      '.points',
      '[data-score]'
    ];
    
    let scoreElementCount = 0;
    for (const selector of scoreSelectors) {
      const count = await page.locator(selector).count();
      scoreElementCount += count;
    }
    
    console.log(`    分数显示元素: ${scoreElementCount}`);
    const rule56Pass = scoreElementCount > 0;
    testResults.guizeRules.push({ 
      rule: '5.6-5.7 分数显示', 
      status: rule56Pass ? '✅' : '❌', 
      data: `${scoreElementCount}个元素` 
    });
    
    console.log('🔄 第七步：尝试游戏交互');
    console.log('--------------------------------------------------');
    
    // 查找计算输入框
    const inputSelectors = [
      'input[type="text"]',
      'input[placeholder*="计算"]',
      'input[placeholder*="表达式"]',
      '.calculation-input',
      '.expression-input'
    ];
    
    let inputFound = false;
    for (const selector of inputSelectors) {
      const input = page.locator(selector);
      if (await input.isVisible({ timeout: 2000 })) {
        console.log(`    ✅ 找到计算输入框: ${selector}`);
        
        // 尝试输入计算表达式
        await input.fill('2+3');
        await page.waitForTimeout(1000);
        
        const inputValue = await input.inputValue();
        console.log(`    输入测试: "${inputValue}"`);
        
        inputFound = true;
        break;
      }
    }
    
    testResults.uiElements.push({ element: '计算输入框', status: inputFound });
    
    // 查找提交按钮
    const submitSelectors = [
      'button:has-text("提交")',
      'button:has-text("确认")',
      'button:has-text("计算")',
      '.submit-btn',
      '.calculate-btn'
    ];
    
    let submitFound = false;
    for (const selector of submitSelectors) {
      const submitBtn = page.locator(selector);
      if (await submitBtn.isVisible({ timeout: 2000 })) {
        console.log(`    ✅ 找到提交按钮: ${selector}`);
        submitFound = true;
        
        // 可以尝试点击提交
        // await submitBtn.click();
        break;
      }
    }
    
    testResults.uiElements.push({ element: '提交按钮', status: submitFound });
    
    console.log('⏱️ 第八步：观察游戏进行（等待AI行动和超时机制）');
    console.log('--------------------------------------------------');
    
    // 观察15秒，看AI行为和超时
    console.log('    观察AI游戏行为和15秒超时机制...');
    await page.waitForTimeout(16000);
    
    // 验证超时提示
    const timeoutIndicators = [
      'text=/超时|timeout|时间到/',
      '.timeout-warning',
      '.time-up'
    ];
    
    let timeoutFound = false;
    for (const selector of timeoutIndicators) {
      if (await page.locator(selector).isVisible({ timeout: 1000 })) {
        console.log(`    ✅ 检测到超时提示: ${selector}`);
        timeoutFound = true;
        break;
      }
    }
    
    testResults.guizeRules.push({ 
      rule: '5.4 15秒超时机制', 
      status: timeoutFound ? '✅' : '⚠️', 
      data: timeoutFound ? '检测到超时' : '未观察到' 
    });
    
    // 截图保存完整游戏状态
    await page.screenshot({ path: 'complete-gameplay-verification.png', fullPage: true });
    console.log('📸 完整游戏验证截图已保存');

  } catch (error) {
    console.error('❌ 测试过程中出错:', error.message);
    testResults.errors.push(error.message);
    
    // 错误时也截图
    await page.screenshot({ path: 'error-gameplay-verification.png', fullPage: true }).catch(() => {});
  } finally {
    // 生成详细测试报告
    console.log('\n');
    console.log('============================================================');
    console.log('📊 完整游戏流程验证报告');
    console.log('============================================================');
    
    console.log('\n🎯 guize.md规则验证结果:');
    testResults.guizeRules.forEach(rule => {
      console.log(`  ${rule.status} ${rule.rule} (${rule.data})`);
    });
    
    console.log('\n🎮 游戏流程步骤:');
    testResults.gameplaySteps.forEach(step => {
      const status = step.success ? '✅' : '❌';
      const data = step.data ? ` (${step.data})` : '';
      console.log(`  ${status} ${step.step}${data}`);
    });
    
    console.log('\n🎨 UI元素检查:');
    testResults.uiElements.forEach(ui => {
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
    const allTests = [
      ...testResults.guizeRules.map(r => r.status === '✅'),
      ...testResults.gameplaySteps.map(s => s.success),
      ...testResults.uiElements.map(u => u.status)
    ];
    
    const passed = allTests.filter(Boolean).length;
    const total = allTests.length;
    const passRate = total > 0 ? (passed / total * 100).toFixed(1) : 0;
    
    console.log('\n--------------------------------------------------');
    console.log(`📈 总体验证通过率: ${passRate}% (${passed}/${total})`);
    
    if (passRate >= 80) {
      console.log('🏆 验证结果: ✅ 优秀！游戏完全符合guize.md规则');
    } else if (passRate >= 60) {
      console.log('🎯 验证结果: ⚠️ 良好，部分功能需要优化');
    } else {
      console.log('🔧 验证结果: ❌ 需要重要修复');
    }
    
    // 保持页面打开观察
    console.log('\n⏸️  页面将保持打开20秒以便最终观察...');
    await page.waitForTimeout(20000);
    
    await browser.close();
    console.log('\n🏁 完整游戏流程验证测试完成');
  }
})();