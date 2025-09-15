const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ 
    viewport: { width: 475, height: 950 }
  });
  const page = await context.newPage();

  console.log('1. 直接访问多人游戏大厅...');
  await page.goto('http://localhost:3001/multiplayer/lobby');
  await page.waitForTimeout(3000);
  
  console.log('2. 点击创建房间...');
  await page.click('text=🏠 创建房间');
  await page.waitForTimeout(3000);
  
  console.log('3. 选择游戏模式并创建...');
  await page.click('text=🚀 创建房间');
  await page.waitForTimeout(5000);
  
  console.log('4. 添加虚拟对手...');
  for (let i = 0; i < 3; i++) {
    await page.click('text=🤖 添加虚拟对手');
    await page.waitForTimeout(1000);
  }
  
  console.log('5. 开始游戏...');
  await page.click('text=🎯 开始游戏');
  await page.waitForTimeout(8000);
  
  console.log('6. 截图检查调整后的桌子尺寸...');
  await page.screenshot({ path: 'table-size-test.png' });
  
  console.log('7. 保持15秒观察...');
  await page.waitForTimeout(15000);
  
  await browser.close();
  console.log('桌子尺寸测试完成');
})();