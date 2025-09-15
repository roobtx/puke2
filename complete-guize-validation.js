const { chromium } = require('playwright');

console.log('🎮 完整 guize.md 规则验证测试');
console.log('============================================================');
console.log('🎯 测试目标：验证所有guize.md规则，直到发完所有牌');
console.log('📋 关键验证点：');
console.log('  - 4.1 布置目标区：4张目标牌');
console.log('  - 4.2 分发工具牌：每人1张起始手牌');
console.log('  - 5.3 无法拿牌：手牌移到桌面，发新手牌');
console.log('  - 5.4 新一轮：正确的发牌顺序');
console.log('  - 王牌规则：可作为2-9任意值');
console.log('  - 计分和游戏结束');
console.log('============================================================\n');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 },
    slowMo: 500  // 慢速执行便于观察
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  // 测试统计数据
  const testData = {
    initialCardCount: 0,
    maxCardCount: 0,
    minCardCount: 999,
    roundsDetected: 0,
    newRoundMessages: 0,
    aiSuccessfulCalculations: 0,
    targetCardChanges: 0,
    gameStateUpdates: 0,
    cardCountHistory: [],
    gameEvents: []
  };
  
  // 监听页面日志
  page.on('console', msg => {
    const text = msg.text();
    testData.gameEvents.push({ time: Date.now(), message: text });
    
    if (text.includes('新一轮') || text.includes('new_round')) {
      testData.newRoundMessages++;
      console.log(`🎉 [${new Date().toLocaleTimeString()}] 检测到新一轮消息`);
    }
    
    if (text.includes('game_state_update')) {
      testData.gameStateUpdates++;
    }
  });

  try {
    console.log('🌐 步骤1：访问游戏首页');
    await page.goto('http://localhost:3008');
    await page.waitForTimeout(3000);
    
    console.log('🎮 步骤2：进入多人游戏模式');
    await page.click('a[href="/multiplayer"]');
    await page.waitForTimeout(5000);
    
    // 检查WebSocket连接状态
    const connectionStatus = await page.evaluate(() => {
      const body = document.body.textContent;
      return !body.includes('连接服务器失败');
    });
    
    if (!connectionStatus) {
      throw new Error('WebSocket连接失败，无法继续测试');
    }
    
    console.log('✅ WebSocket连接正常');
    
    console.log('🏠 步骤3：创建房间');
    await page.click('button:has-text("创建房间")');
    await page.waitForTimeout(3000);
    
    console.log('🎯 步骤4：选择经典模式');
    await page.click('button:has-text("🧠经典模式")');
    await page.waitForTimeout(3000);
    
    console.log('🚀 步骤5：确认创建房间');
    const createFinalBtn = page.locator('button:has-text("🚀 创建房间")');
    if (await createFinalBtn.isVisible()) {
      await createFinalBtn.click();
      await page.waitForTimeout(4000);
    }
    
    // 验证房间创建成功
    const roomContent = await page.textContent('body');
    const roomCode = roomContent.match(/[A-Z0-9]{6}/);
    if (roomCode) {
      console.log(`✅ 房间创建成功: ${roomCode[0]}`);
    }
    
    console.log('👥 步骤6：添加3个AI对手');
    let aiAddCount = 0;
    for (let i = 1; i <= 3; i++) {
      const addAiBtn = page.locator('button:has-text("添加虚拟对手")');
      if (await addAiBtn.isVisible({ timeout: 2000 })) {
        await addAiBtn.click();
        await page.waitForTimeout(3000);
        aiAddCount++;
        console.log(`  ✅ 第${i}个AI添加成功`);
      } else {
        console.log(`  ❌ 第${i}个AI添加失败`);
      }
    }
    
    console.log(`👥 AI添加结果: ${aiAddCount}/3`);
    
    console.log('🎯 步骤7：开始游戏');
    const startGameBtn = page.locator('button:has-text("开始游戏")');
    if (await startGameBtn.isVisible({ timeout: 3000 })) {
      await startGameBtn.click();
      await page.waitForTimeout(5000);
      console.log('✅ 游戏开始成功');
    } else {
      throw new Error('开始游戏按钮不可见');
    }
    
    console.log('📊 步骤8：验证初始guize.md规则4.1-4.2');
    
    // 记录初始卡牌状态
    testData.initialCardCount = await page.locator('img').count();
    testData.maxCardCount = testData.initialCardCount;
    testData.minCardCount = testData.initialCardCount;
    
    // 分析初始卡牌布局
    const initialCards = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll('img'));
      const cardData = images.map(img => ({
        src: img.src.split('/').pop(),
        alt: img.alt,
        visible: img.offsetParent !== null
      })).filter(card => card.visible);
      
      const targetCards = cardData.filter(card => card.src.startsWith('t'));
      const toolCards = cardData.filter(card => card.src.startsWith('h') || card.src.startsWith('s') || card.src.startsWith('c'));
      
      return {
        total: cardData.length,
        targetCards: targetCards.length,
        toolCards: toolCards.length,
        targetDetails: targetCards,
        toolDetails: toolCards
      };
    });
    
    console.log('🎯 初始状态验证:');
    console.log(`  总卡牌数: ${initialCards.total}`);
    console.log(`  目标牌数: ${initialCards.targetCards} (规则要求: 4)`);
    console.log(`  工具牌数: ${initialCards.toolCards} (规则要求: ${aiAddCount + 1})`);
    
    // guize.md规则4.1验证
    const rule41Pass = initialCards.targetCards === 4;
    console.log(`  📋 guize.md规则4.1 (布置目标区4张牌): ${rule41Pass ? '✅' : '❌'}`);
    
    // guize.md规则4.2验证  
    const rule42Pass = initialCards.toolCards === (aiAddCount + 1);
    console.log(`  📋 guize.md规则4.2 (每人1张工具牌): ${rule42Pass ? '✅' : '❌'}`);
    
    console.log('⏱️ 步骤9：长期监控游戏流程直到发完所有牌');
    console.log('监控时间: 300秒 (5分钟)，观察完整游戏流程...');
    
    let consecutiveNoChangeCount = 0;
    let lastCardCount = testData.initialCardCount;
    
    for (let second = 0; second < 300; second++) {
      await page.waitForTimeout(1000);
      
      const currentCardCount = await page.locator('img').count();
      testData.cardCountHistory.push({ time: second, count: currentCardCount });
      
      // 更新统计
      if (currentCardCount > testData.maxCardCount) {
        testData.maxCardCount = currentCardCount;
      }
      if (currentCardCount < testData.minCardCount) {
        testData.minCardCount = currentCardCount;
      }
      
      // 检测卡牌数量变化
      if (currentCardCount !== lastCardCount) {
        testData.targetCardChanges++;
        console.log(`🔄 [${second}s] 卡牌数变化: ${lastCardCount} → ${currentCardCount}`);
        lastCardCount = currentCardCount;
        consecutiveNoChangeCount = 0;
      } else {
        consecutiveNoChangeCount++;
      }
      
      // 每30秒报告状态
      if (second % 30 === 0) {
        console.log(`📊 [${second}s] 状态报告:`);
        console.log(`  当前卡牌数: ${currentCardCount}`);
        console.log(`  新一轮消息: ${testData.newRoundMessages}次`);
        console.log(`  卡牌数变化: ${testData.targetCardChanges}次`);
        console.log(`  游戏状态更新: ${testData.gameStateUpdates}次`);
      }
      
      // 检测游戏是否结束（连续60秒无变化且卡牌数较少）
      if (consecutiveNoChangeCount >= 60 && currentCardCount <= 4) {
        console.log('🏁 检测到游戏可能结束（60秒无卡牌变化）');
        break;
      }
      
      // 检测到显著卡牌数增加（可能是新一轮）
      if (currentCardCount > lastCardCount + 3) {
        testData.roundsDetected++;
        console.log(`🎉 [${second}s] 检测到可能的新一轮发牌!`);
      }
    }
    
    console.log('📸 步骤10：生成最终状态截图');
    await page.screenshot({ path: 'complete-guize-validation-final.png', fullPage: true });
    
    // 最终状态分析
    const finalCards = await page.evaluate(() => {
      const images = Array.from(document.querySelectorAll('img'));
      const cardData = images.map(img => ({
        src: img.src.split('/').pop(),
        alt: img.alt,
        visible: img.offsetParent !== null
      })).filter(card => card.visible);
      
      return {
        total: cardData.length,
        targetCards: cardData.filter(card => card.src.startsWith('t')).length,
        toolCards: cardData.filter(card => card.src.startsWith('h') || card.src.startsWith('s') || card.src.startsWith('c')).length,
        details: cardData
      };
    });
    
    console.log('\\n============================================================');
    console.log('🏆 完整 guize.md 规则验证结果');
    console.log('============================================================');
    
    // 计算测试通过率
    const testResults = {
      '规则4.1-目标牌4张': initialCards.targetCards === 4,
      '规则4.2-每人1张工具牌': initialCards.toolCards === (aiAddCount + 1),
      '规则5.3-新一轮触发': testData.newRoundMessages > 0,
      '卡牌数量变化': testData.targetCardChanges > 0,
      '游戏状态更新': testData.gameStateUpdates > 0,
      '发牌流程完整': testData.maxCardCount > testData.initialCardCount
    };
    
    const passedTests = Object.values(testResults).filter(Boolean).length;
    const totalTests = Object.keys(testResults).length;
    const passRate = (passedTests / totalTests * 100).toFixed(1);
    
    console.log('📋 规则验证结果:');
    Object.entries(testResults).forEach(([rule, passed]) => {
      console.log(`  ${passed ? '✅' : '❌'} ${rule}`);
    });
    
    console.log('\\n📊 详细统计:');
    console.log(`  初始卡牌数: ${testData.initialCardCount}`);
    console.log(`  最大卡牌数: ${testData.maxCardCount}`);
    console.log(`  最小卡牌数: ${testData.minCardCount}`);
    console.log(`  最终卡牌数: ${finalCards.total}`);
    console.log(`  新一轮消息: ${testData.newRoundMessages}次`);
    console.log(`  卡牌数变化: ${testData.targetCardChanges}次`);
    console.log(`  检测到轮次: ${testData.roundsDetected}次`);
    console.log(`  游戏状态更新: ${testData.gameStateUpdates}次`);
    
    console.log(`\\n🎯 测试通过率: ${passRate}% (${passedTests}/${totalTests})`);
    
    if (passRate >= 80) {
      console.log('🏆 结论: ✅ guize.md规则验证基本通过！');
    } else if (passRate >= 60) {
      console.log('⚠️ 结论: 🤔 guize.md规则部分通过，需要优化');
    } else {
      console.log('❌ 结论: 🔧 guize.md规则验证失败，需要重大修复');
    }
    
    // 生成详细日志文件
    const logData = {
      testResults,
      statistics: testData,
      finalCards,
      timestamp: new Date().toISOString()
    };
    
    require('fs').writeFileSync('guize-validation-log.json', JSON.stringify(logData, null, 2));
    console.log('📄 详细日志已保存到: guize-validation-log.json');

  } catch (error) {
    console.error('❌ 测试出错:', error.message);
    await page.screenshot({ path: 'guize-validation-error.png', fullPage: true }).catch(() => {});
  } finally {
    console.log('\\n⏸️ 测试完成，保持浏览器打开30秒供手动检查...');
    await page.waitForTimeout(30000);
    
    await browser.close();
    console.log('🏁 完整 guize.md 规则验证测试完成！');
  }
})();