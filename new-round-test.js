const { chromium } = require('playwright');

console.log('🔧 新一轮逻辑专项测试');
console.log('============================================================');
console.log('🎯 测试目标：验证所有玩家跳过后是否触发新一轮和发牌逻辑');
console.log('============================================================\n');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 }
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  // 监听WebSocket消息
  let gameStateUpdates = 0;
  let newRoundMessages = 0;
  
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('game_state_update')) {
      gameStateUpdates++;
    }
    if (text.includes('new_round_started') || text.includes('新一轮')) {
      newRoundMessages++;
      console.log(`🎉 检测到新一轮消息: ${text}`);
    }
  });

  try {
    console.log('🌐 访问首页...');
    await page.goto('http://localhost:3005');
    await page.waitForTimeout(2000);
    
    console.log('🎮 进入多人游戏...');
    await page.click('a[href="/multiplayer"]');
    await page.waitForTimeout(3000);
    
    console.log('🏠 创建房间...');
    await page.click('button:has-text("创建房间")');
    await page.waitForTimeout(2000);
    
    console.log('🎯 选择经典模式...');
    await page.click('button:has-text("🧠经典模式")');
    await page.waitForTimeout(2000);
    
    console.log('🚀 确认创建房间...');
    const createFinalBtn = page.locator('button:has-text("🚀 创建房间")');
    if (await createFinalBtn.isVisible()) {
      await createFinalBtn.click();
      await page.waitForTimeout(3000);
    }
    
    // 添加AI对手
    console.log('👥 添加3个AI对手...');
    for (let i = 1; i <= 3; i++) {
      const addAiBtn = page.locator('button:has-text("添加虚拟对手")');
      if (await addAiBtn.isVisible({ timeout: 2000 })) {
        await addAiBtn.click();
        await page.waitForTimeout(2000);
        console.log(`  ✅ 第${i}个AI添加成功`);
      }
    }
    
    // 开始游戏
    console.log('🎯 开始游戏...');
    const startGameBtn = page.locator('button:has-text("开始游戏")');
    if (await startGameBtn.isVisible({ timeout: 3000 })) {
      await startGameBtn.click();
      await page.waitForTimeout(5000);
      console.log('✅ 游戏开始成功');
    }
    
    console.log('⏱️ 监控游戏状态60秒，观察新一轮逻辑...');
    
    let initialCardCount = 0;
    let currentCardCount = 0;
    let newRoundDetected = false;
    
    // 记录初始卡牌数
    initialCardCount = await page.locator('img').count();
    console.log(`📊 初始卡牌数: ${initialCardCount}`);
    
    for (let second = 0; second < 60; second++) {
      await page.waitForTimeout(1000);
      
      currentCardCount = await page.locator('img').count();
      
      // 每5秒报告状态
      if (second % 5 === 0) {
        console.log(`  [${second}秒] 当前卡牌数: ${currentCardCount}，状态更新: ${gameStateUpdates}次，新一轮消息: ${newRoundMessages}次`);
      }
      
      // 检查是否有新一轮迹象
      if (currentCardCount > initialCardCount + 2) { // 明显增加说明有新发牌
        newRoundDetected = true;
        console.log(`🎉 [${second}秒] 检测到新发牌！卡牌数从${initialCardCount}增加到${currentCardCount}`);
        break;
      }
      
      // 检查卡牌数量变化模式
      if (second > 10 && currentCardCount < initialCardCount - 2) {
        console.log(`⚠️ [${second}秒] 卡牌数量大幅减少：从${initialCardCount}到${currentCardCount}，可能需要新一轮`);
      }
    }
    
    await page.screenshot({ path: 'new-round-test-final.png', fullPage: true });
    console.log('📸 最终截图已保存');
    
    // 测试结果分析
    console.log('\\n============================================================');
    console.log('🔧 新一轮逻辑测试结果分析');
    console.log('============================================================');
    
    const finalCardCount = await page.locator('img').count();
    const testResults = {
      initialCards: initialCardCount,
      finalCards: finalCardCount,
      cardChangeDetected: finalCardCount !== initialCardCount,
      newRoundTriggered: newRoundDetected,
      gameStateUpdates: gameStateUpdates,
      newRoundMessages: newRoundMessages
    };
    
    Object.entries(testResults).forEach(([key, value]) => {
      const status = typeof value === 'boolean' ? (value ? '✅' : '❌') : value;
      console.log(`  ${key}: ${status}`);
    });
    
    if (newRoundDetected) {
      console.log('\\n🏆 结论: ✅ 新一轮逻辑正常工作！');
    } else if (testResults.cardChangeDetected) {
      console.log('\\n⚠️ 结论: 🤔 有游戏活动但未检测到明显新一轮');
    } else {
      console.log('\\n❌ 结论: 🔧 新一轮逻辑需要修复');
    }

  } catch (error) {
    console.error('❌ 测试出错:', error.message);
    await page.screenshot({ path: 'new-round-test-error.png', fullPage: true }).catch(() => {});
  } finally {
    console.log('\\n⏸️ 测试完成，关闭浏览器...');
    await browser.close();
    console.log('🏁 新一轮逻辑专项测试完成！');
  }
})();