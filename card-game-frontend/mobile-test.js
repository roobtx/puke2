const { chromium } = require('playwright');

(async () => {
  // 启动浏览器
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ 
    viewport: { width: 475, height: 950 }
  });
  const page = await context.newPage();

  // 访问多人游戏主页
  await page.goto('http://localhost:3001/multiplayer');
  
  // 等待页面加载
  await page.waitForTimeout(2000);
  
  // 点击开始游戏按钮 (如果有的话)
  try {
    await page.click('button:has-text("开始对战")');
    await page.waitForTimeout(3000);
  } catch (e) {
    console.log('没有找到开始对战按钮，直接等待');
  }
  
  // 等待游戏界面加载
  await page.waitForTimeout(5000);
  
  // 截图检查布局
  await page.screenshot({ path: 'mobile-test-layout.png', fullPage: false });
  
  console.log('已截图到 mobile-test-layout.png 进行检查');
  console.log('请检查桌面牌是否居中且无重叠');
  
  // 保持浏览器打开10秒便于观察  
  await page.waitForTimeout(10000);
  
  await browser.close();
})();