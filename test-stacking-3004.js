/**
 * 测试堆叠工具牌点击 - 使用3004端口
 */

const { chromium } = require('playwright');

async function testStacking() {
  console.log('🧪 测试堆叠工具牌点击功能\n');
  console.log('📍 前端运行在: http://localhost:3004');
  console.log('📍 后端运行在: http://localhost:3002\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  try {
    await page.goto('http://localhost:3004');
    console.log('✅ 成功打开游戏页面');
    console.log('\n📝 请手动测试:');
    console.log('  1. 点击"开始对战"');
    console.log('  2. 输入用户名并创建房间');
    console.log('  3. 添加3个AI玩家');
    console.log('  4. 开始游戏');
    console.log('  5. 等待发牌，当桌面工具牌≥5张时');
    console.log('  6. 尝试点击堆叠的工具牌');
    console.log('  7. 验证是否能正确选中\n');
    
    console.log('⏳ 浏览器将保持打开，手动测试完成后关闭...\n');
    
    // 保持打开5分钟
    await page.waitForTimeout(300000);
  } catch (error) {
    if (!error.message.includes('closed')) {
      console.error('错误:', error.message);
    }
  }
  
  console.log('👋 测试结束');
}

testStacking();