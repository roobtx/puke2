const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ 
    viewport: { width: 475, height: 950 }
  });
  const page = await context.newPage();

  console.log('1. 访问主页...');
  await page.goto('http://localhost:3001');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'debug-1-homepage.png' });
  
  console.log('2. 点击4人对战模式...');
  await page.click('text=4人对战模式');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'debug-2-multiplayer.png' });
  
  console.log('3. 查找并点击开始对战按钮...');
  await page.click('text=开始对战');
  await page.waitForTimeout(8000);
  await page.screenshot({ path: 'debug-3-game-loading.png' });
  
  console.log('4. 等待更长时间加载游戏...');
  await page.waitForTimeout(10000);
  await page.screenshot({ path: 'debug-4-final-state.png' });
  
  console.log('5. 查看页面内容...');
  const pageContent = await page.content();
  console.log('页面标题:', await page.title());
  console.log('当前URL:', page.url());
  
  await browser.close();
  console.log('调试测试完成');
})();