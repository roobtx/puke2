const { chromium } = require('playwright');

(async () => {
  console.log('🧪 强制创建堆叠状态测试\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 300
  });
  
  const page = await browser.newPage();
  page.setViewportSize({ width: 475, height: 950 });
  
  // 监听控制台
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('堆叠点击')) {
      console.log('✨ 控制台:', text);
    }
  });
  
  try {
    console.log('📍 直接访问游戏页面...');
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(2000);
    
    // 如果不在游戏中，创建一个游戏
    const inGame = await page.$('[data-testid="table-tool-card"]');
    if (!inGame) {
      console.log('⚠️ 不在游戏中，创建新游戏...');
      
      // 进入多人游戏
      await page.goto('http://localhost:3001/multiplayer');
      await page.waitForTimeout(2000);
      
      // 输入用户名
      const usernameInput = page.locator('input').first();
      if (await usernameInput.isVisible()) {
        await usernameInput.fill('堆叠测试');
        await page.locator('button:has-text("开始")').first().click();
        await page.waitForTimeout(2000);
      }
      
      // 创建房间
      await page.locator('text=大厅').first().click();
      await page.waitForTimeout(1000);
      
      await page.locator('button:has-text("创建房间")').first().click();
      await page.waitForTimeout(2000);
      
      // 添加3个AI玩家
      console.log('🤖 添加AI玩家...');
      for (let i = 0; i < 3; i++) {
        await page.locator('text=🤖 添加AI玩家').first().click();
        await page.waitForTimeout(1500);
      }
      
      // 开始游戏
      await page.locator('button:has-text("🚀 开始游戏")').first().click();
      await page.waitForTimeout(4000);
    }
    
    // 持续监控工具牌数量
    console.log('⏳ 监控工具牌数量，等待堆叠状态...\n');
    
    let maxCards = 0;
    let attempts = 0;
    let testCompleted = false;
    
    while (!testCompleted && attempts < 50) {
      attempts++;
      await page.waitForTimeout(2000);
      
      // 检查桌面工具牌
      const tableCards = await page.$$('[data-testid="table-tool-card"]');
      
      if (tableCards.length > maxCards) {
        maxCards = tableCards.length;
        console.log(`📊 第${attempts}次检查: 桌面有 ${tableCards.length} 张工具牌`);
        
        if (tableCards.length >= 5) {
          console.log('\n🎉 检测到堆叠状态（≥5张）！\n');
          
          // 等待动画完成
          await page.waitForTimeout(1000);
          
          // 测试点击功能
          console.log('🖱️ 测试点击第1张堆叠工具牌...');
          await tableCards[0].click();
          await page.waitForTimeout(1000);
          
          // 检查选中状态
          const selected1 = await page.$$('.ring-3.ring-blue-400, .ring-blue-400');
          console.log(`  结果: ${selected1.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
          
          if (tableCards.length > 1) {
            console.log('\n🖱️ 测试点击第2张堆叠工具牌...');
            await tableCards[1].click();
            await page.waitForTimeout(1000);
            
            const selected2 = await page.$$('.ring-3.ring-blue-400, .ring-blue-400');
            console.log(`  结果: ${selected2.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
          }
          
          if (tableCards.length > 2) {
            console.log('\n🖱️ 测试点击第3张堆叠工具牌...');
            await tableCards[2].click();
            await page.waitForTimeout(1000);
            
            const selected3 = await page.$$('.ring-3.ring-blue-400, .ring-blue-400');
            console.log(`  结果: ${selected3.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
          }
          
          // 测试结果
          console.log('\n' + '='.repeat(50));
          if (selected1.length > 0) {
            console.log('🎉 堆叠工具牌点击功能已修复！');
          } else {
            console.log('❌ 堆叠工具牌点击问题仍然存在');
          }
          
          testCompleted = true;
          break;
        }
      }
      
      // 如果是玩家回合，执行动作
      const isMyTurn = await page.$eval('body', () => {
        const turnText = document.body.textContent;
        return turnText.includes('你的回合') || turnText.includes('Your turn');
      }).catch(() => false);
      
      if (isMyTurn) {
        // 尝试点击手牌
        const handCards = await page.$$('[data-testid="hand-tool-card"]');
        if (handCards.length > 0 && Math.random() > 0.5) {
          console.log('  🎮 我的回合，点击手牌...');
          await handCards[0].click();
          await page.waitForTimeout(1000);
        }
        
        // 跳过
        const skipBtn = await page.$('button:has-text("跳过")');
        if (skipBtn) {
          console.log('  ⏭️ 点击跳过...');
          await skipBtn.click();
        }
      }
    }
    
    if (!testCompleted) {
      console.log(`\n⚠️ 测试结束，最多达到 ${maxCards} 张工具牌`);
      if (maxCards < 5) {
        console.log('💡 未能达到堆叠状态（需要≥5张）');
      }
    }
    
    // 截图
    await page.screenshot({ path: 'force-stacking-result.png', fullPage: true });
    console.log('\n📸 截图已保存: force-stacking-result.png');
    
    console.log('\n⏸️ 保持浏览器打开15秒供手动验证...');
    await page.waitForTimeout(15000);
    
  } catch (error) {
    console.error('❌ 测试错误:', error.message);
    await page.screenshot({ path: 'force-stacking-error.png' });
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
})();