const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ 
    viewport: { width: 475, height: 950 }
  });
  const page = await context.newPage();

  // 直接访问主页
  await page.goto('http://localhost:3001');
  await page.waitForTimeout(2000);
  
  // 截图主页
  await page.screenshot({ path: 'homepage-test.png' });
  
  // 尝试点击多人游戏
  try {
    await page.click('text=4人对战模式');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'multiplayer-page.png' });
  } catch (e) {
    console.log('未找到4人对战按钮');
  }
  
  await browser.close();
  console.log('测试完成');
})();