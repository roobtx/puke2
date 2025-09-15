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
  
  console.log('2. 点击4人对战模式...');
  await page.click('text=4人对战模式');
  await page.waitForTimeout(3000);
  
  console.log('3. 查找并点击开始对战按钮...');
  await page.click('text=开始对战');
  await page.waitForTimeout(5000);
  
  console.log('4. 等待游戏界面完全加载...');
  // 等待桌面和卡牌显示
  await page.waitForSelector('.bg-green-600', { timeout: 10000 });
  await page.waitForTimeout(3000);
  
  console.log('5. 截图检查桌面牌布局...');
  await page.screenshot({ path: 'game-layout-test.png', fullPage: false });
  
  console.log('6. 检查桌面牌是否居中且无重叠');
  
  // 保持浏览器开启15秒以便观察
  await page.waitForTimeout(15000);
  
  await browser.close();
  console.log('完整测试完成 - 请检查 game-layout-test.png');
})();