const { chromium } = require('playwright');

(async () => {
  console.log('🎯 直接测试堆叠工具牌点击');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500
  });
  
  const page = await browser.newPage();
  page.setViewportSize({ width: 475, height: 950 });
  
  // 监听调试日志
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('堆叠工具牌被点击')) {
      console.log('✅ 检测到点击事件:', text);
    }
  });
  
  try {
    // 访问已经运行的游戏
    await page.goto('http://localhost:3000/multiplayer/game/TEST123');
    await page.waitForTimeout(3000);
    
    // 查找所有桌面工具牌
    const cards = await page.$$('[data-testid="table-tool-card"]');
    console.log(`找到 ${cards.length} 张桌面工具牌`);
    
    if (cards.length > 0) {
      // 尝试点击第一张牌
      console.log('点击第一张牌...');
      await cards[0].click();
      await page.waitForTimeout(1000);
      
      // 尝试用JavaScript直接点击
      console.log('使用JavaScript点击...');
      await page.evaluate(() => {
        const card = document.querySelector('[data-testid="table-tool-card"]');
        if (card) {
          card.click();
          console.log('JavaScript点击执行');
        }
      });
      await page.waitForTimeout(1000);
      
      // 尝试触发自定义事件
      console.log('手动触发点击事件...');
      await page.evaluate(() => {
        const card = document.querySelector('[data-testid="table-tool-card"]');
        if (card) {
          const event = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window
          });
          card.dispatchEvent(event);
          console.log('手动事件已触发');
        }
      });
    }
    
    console.log('⏸️ 保持浏览器打开供手动测试...');
    await page.waitForTimeout(60000);
    
  } catch (error) {
    console.error('测试错误:', error.message);
  } finally {
    await browser.close();
  }
})();