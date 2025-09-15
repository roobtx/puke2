const { chromium } = require('playwright');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function intelligentGameTest() {
  console.log('🧠 启动智能游戏自动化测试 - 真实算牌和操作\n');
  console.log('🎯 测试终点：成功打完一局，并结算计分\n');

  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500,
  });
  const INTERACTIVE_NO_PROMPT = process.env.INTERACTIVE_NO_PROMPT === '1';
  const INTERACTIVE = process.env.INTERACTIVE === '1';
  const INTERACTIVE_WAIT_MS = parseInt(process.env.INTERACTIVE_WAIT_MS || '60000', 10);

  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 },
      deviceScaleFactor: 2,
    });

    const page = await context.newPage();

    // 1. 启动游戏 - 先进入首页
    console.log('📱 进入游戏页面...');
    await page.goto(BASE_URL);
    await page.waitForTimeout(2000);
    if (INTERACTIVE && !INTERACTIVE_NO_PROMPT) {\n      await new Promise((resolve) => {\n        const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });\n        rl.question('按回车键结束并关闭浏览器...', () => { rl.close(); resolve(); });\n      });\n    }\n    await browser.close();
    console.log('🏁 测试结束');
  }
}

// 执行测试
intelligentGameTest().catch(console.error);
