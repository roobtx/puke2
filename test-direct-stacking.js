const { chromium } = require('playwright');

(async () => {
  console.log('🧪 直接测试堆叠工具牌点击功能\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500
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
    console.log('📍 访问多人游戏页面...');
    await page.goto('http://localhost:3001/multiplayer');
    await page.waitForTimeout(2000);
    
    // 输入用户名
    const usernameInput = page.locator('input').first();
    if (await usernameInput.isVisible()) {
      await usernameInput.fill('测试堆叠');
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
      await page.waitForTimeout(2000);
    }
    
    // 开始游戏
    await page.locator('button:has-text("🚀 开始游戏")').first().click();
    await page.waitForTimeout(4000);
    
    console.log('⏳ 监控游戏进行，等待堆叠状态（≥5张工具牌）...\n');
    
    let stackingFound = false;
    let attempts = 0;
    let lastToolCardCount = 0;
    
    while (!stackingFound && attempts < 40) {
      attempts++;
      await page.waitForTimeout(3000);
      
      // 检查桌面工具牌数量
      const tableToolCards = await page.$$('[data-testid="table-tool-card"]');
      
      if (tableToolCards.length !== lastToolCardCount) {
        console.log(`📊 第${attempts}次检查: 桌面有 ${tableToolCards.length} 张工具牌`);
        lastToolCardCount = tableToolCards.length;
      }
      
      if (tableToolCards.length >= 5) {
        console.log('\n✅ 检测到堆叠状态！开始测试点击功能...\n');
        stackingFound = true;
        
        // 等待一下让堆叠动画完成
        await page.waitForTimeout(1500);
        
        // 测试点击第一张堆叠工具牌
        console.log('🖱️ 点击第1张堆叠工具牌...');
        await tableToolCards[0].click();
        await page.waitForTimeout(1500);
        
        // 检查是否有选中效果
        const selectedCards1 = await page.$$('.ring-3.ring-blue-400, .ring-blue-400');
        console.log(`结果: ${selectedCards1.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
        
        if (tableToolCards.length > 1) {
          // 测试点击第二张堆叠工具牌
          console.log('\n🖱️ 点击第2张堆叠工具牌...');
          await tableToolCards[1].click();
          await page.waitForTimeout(1500);
          
          const selectedCards2 = await page.$$('.ring-3.ring-blue-400, .ring-blue-400');
          console.log(`结果: ${selectedCards2.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
        }
        
        // 最终判断
        console.log('\n' + '='.repeat(50));
        if (selectedCards1.length > 0) {
          console.log('🎉 堆叠工具牌点击功能正常工作！');
        } else {
          console.log('❌ 堆叠工具牌点击问题仍然存在');
        }
        
        break;
      }
      
      // 如果是玩家回合但没有堆叠，跳过或随机点击
      const isMyTurn = await page.$eval('body', () => {
        const turnText = document.body.textContent;
        return turnText.includes('你的回合') || turnText.includes('Your turn');
      }).catch(() => false);
      
      if (isMyTurn) {
        // 如果有工具牌，尝试做一些操作
        if (tableToolCards.length > 0) {
          const handCards = await page.$$('[data-testid="hand-tool-card"]');
          if (handCards.length > 0) {
            console.log('  🎮 我的回合，尝试点击手牌...');
            await handCards[0].click();
            await page.waitForTimeout(1000);
          }
        }
        
        // 点击跳过
        const skipBtn = await page.$('button:has-text("跳过")');
        if (skipBtn) {
          console.log('  ⏭️ 点击跳过继续游戏...');
          await skipBtn.click();
        }
      }
    }
    
    if (!stackingFound) {
      console.log('\n⚠️ 未能产生堆叠状态（需要5张或以上工具牌）');
      console.log('💡 提示：可能需要多玩几轮才能产生堆叠状态');
    }
    
    // 截图
    await page.screenshot({ path: 'direct-stacking-test-result.png', fullPage: true });
    console.log('\n📸 截图已保存: direct-stacking-test-result.png');
    
    console.log('\n⏸️ 保持浏览器打开20秒供手动验证...');
    await page.waitForTimeout(20000);
    
  } catch (error) {
    console.error('❌ 测试错误:', error.message);
    await page.screenshot({ path: 'direct-stacking-test-error.png' });
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
})();