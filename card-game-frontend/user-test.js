const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--window-size=475,950']
  });
  
  const context = await browser.newContext({ 
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();

  console.log('打开游戏主页...');
  await page.goto('http://localhost:3000');
  
  console.log('游戏已打开，请手动测试！');
  console.log('访问地址: http://localhost:3000');
  console.log('');
  console.log('测试流程提示:');
  console.log('1. 点击 "4人对战模式"');
  console.log('2. 点击 "开始对战"');
  console.log('3. 点击 "🏠 创建房间"');
  console.log('4. 点击 "🚀 创建房间"');
  console.log('5. 添加3个 "🤖 虚拟对手"');
  console.log('6. 点击 "🎯 开始游戏"');
  console.log('');
  console.log('浏览器将保持开启60秒供您测试...');
  
  // 保持浏览器开启60秒
  await page.waitForTimeout(60000);
  
  await browser.close();
  console.log('测试完成！');
})();