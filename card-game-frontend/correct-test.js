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
  
  console.log('3. 点击开始对战...');
  await page.click('text=开始对战');
  await page.waitForTimeout(3000);
  
  console.log('4. 点击创建房间...');
  await page.click('text=创建房间');
  await page.waitForTimeout(3000);
  
  console.log('5. 点击创建房间按钮...');
  await page.click('text=🚀 创建房间');
  await page.waitForTimeout(5000);
  
  console.log('6. 添加3个虚拟对手...');
  for (let i = 0; i < 3; i++) {
    console.log(`添加第${i+1}个虚拟对手...`);
    await page.click('text=🤖 添加虚拟对手');
    await page.waitForTimeout(2000);
  }
  
  console.log('7. 开始游戏...');
  await page.click('text=🎯 开始游戏');
  await page.waitForTimeout(8000);
  
  console.log('8. 等待游戏界面完全加载...');
  // 等待游戏界面的特征元素
  try {
    await page.waitForSelector('.bg-green-600', { timeout: 15000 });
    console.log('✅ 找到游戏桌面！');
  } catch (e) {
    console.log('⚠️ 未找到游戏桌面，继续等待...');
    await page.waitForTimeout(5000);
  }
  
  console.log('9. 截图检查桌面牌布局...');
  await page.screenshot({ path: 'final-layout-test.png', fullPage: false });
  
  console.log('10. 检查页面状态...');
  const currentUrl = page.url();
  console.log('当前页面URL:', currentUrl);
  
  // 检查是否有目标牌
  const targetCards = await page.$$eval('[class*="bg-green-600"] img', 
    (imgs) => imgs.length);
  console.log('找到的卡牌图片数量:', targetCards);
  
  // 保持浏览器开启25秒以便观察桌面牌是否居中且无重叠
  console.log('11. 保持页面开启25秒以便观察桌面牌布局...');
  await page.waitForTimeout(25000);
  
  await browser.close();
  console.log('✅ 完整测试完成！请检查 final-layout-test.png 中的桌面牌是否居中且无重叠');
})();