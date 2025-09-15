const { chromium } = require('playwright');

(async () => {
  console.log('🧪 测试堆叠工具牌点击功能');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500 
  });
  
  const page = await browser.newPage();
  page.setViewportSize({ width: 475, height: 950 });
  
  // 监听控制台输出
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('[DEBUG]') || text.includes('堆叠工具牌')) {
      console.log('  🐛 [控制台]', text);
    }
  });
  
  try {
    console.log('📍 访问游戏页面...');
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(2000);
    
    console.log('📍 快速进入游戏...');
    // 快速进入多人游戏
    await page.click('button:has-text("快速进入多人游戏")').catch(() => {});
    await page.waitForTimeout(1000);
    
    // 创建房间
    await page.click('button:has-text("创建房间")').catch(() => {});
    await page.waitForTimeout(2000);
    
    // 添加AI玩家
    console.log('🤖 添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      await page.click('button:has-text("添加机器人")').catch(() => {});
      await page.waitForTimeout(500);
    }
    
    // 开始游戏
    console.log('🎮 开始游戏...');
    await page.click('button:has-text("准备")').catch(() => {});
    await page.waitForTimeout(3000);
    
    // 等待游戏开始，让AI出牌
    console.log('⏳ 等待AI出牌，产生堆叠状态...');
    await page.waitForTimeout(20000); // 等待20秒让AI出牌
    
    // 检查是否有堆叠的工具牌
    console.log('🔍 检查桌面工具牌...');
    const tableCards = await page.$$('[data-testid="table-tool-card"]');
    console.log(`  📊 发现 ${tableCards.length} 张桌面工具牌`);
    
    if (tableCards.length > 0) {
      console.log('🖱️ 尝试点击第一张堆叠工具牌...');
      
      // 尝试点击第一张牌
      await tableCards[0].click();
      await page.waitForTimeout(1000);
      
      // 再点击第二张（如果有）
      if (tableCards.length > 1) {
        console.log('🖱️ 尝试点击第二张堆叠工具牌...');
        await tableCards[1].click();
        await page.waitForTimeout(1000);
      }
      
      // 检查选中状态
      const selectedCards = await page.$$('.ring-blue-400');
      console.log(`  ✅ 成功选中 ${selectedCards.length} 张牌`);
      
      if (selectedCards.length > 0) {
        console.log('  🎉 堆叠工具牌点击功能正常！');
      } else {
        console.log('  ❌ 堆叠工具牌点击失败，没有牌被选中');
      }
    } else {
      console.log('  ⚠️ 没有找到桌面工具牌，可能还没有进入堆叠状态');
    }
    
    // 截图
    await page.screenshot({ path: 'stacking-test-result.png', fullPage: true });
    console.log('📸 已保存截图: stacking-test-result.png');
    
  } catch (error) {
    console.error('❌ 测试出错:', error.message);
  }
  
  console.log('⏸️ 保持浏览器打开，手动验证...');
  // 不关闭浏览器，让用户手动验证
  await page.waitForTimeout(300000); // 等待5分钟
})();