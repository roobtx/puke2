/**
 * 手动测试启动器 - 使用正确的475x950视口配置
 */

const { chromium } = require('playwright');

async function startManualTest() {
  console.log('📱 启动手动测试环境 (475x950竖屏)...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 100,  // 稍微慢一点，方便手动操作
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }, // 项目标准竖屏比例
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max; U; CPU OS 16_0 like Mac OS X) AppleWebKit/602.1.50 (KHTML, like Gecko) Version/10.0 Mobile/14A5297c Safari/602.1'
  });
  
  const page = await context.newPage();
  
  try {
    console.log('📍 访问游戏主页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    
    console.log('✅ 手动测试环境已准备就绪！');
    console.log('🎮 您现在可以手动测试以下功能：');
    console.log('   1. ✅ 移除了选牌和提示按钮');
    console.log('   2. 🔴 右下角红色X取消按钮');
    console.log('   3. 📊 计算器显示框（手牌上方）');
    console.log('   4. 🟣 紫色括号按钮');
    console.log('   5. 👑 王牌选择器（2-9数字）');
    console.log('   6. 💫 目标牌渐隐效果');
    console.log('   7. ⚙️  Settings表配置（入场费1-6币）');
    console.log('   8. ⏱️  25秒倒计时（自己和对手）');
    console.log('\n🔄 浏览器将保持打开状态，您可以手动测试');
    console.log('🔄 按 Ctrl+C 退出测试\n');
    
    // 设置信号处理，确保浏览器不会自动关闭
    let browserClosed = false;
    process.on('SIGINT', async () => {
      console.log('\n👋 用户请求退出测试');
      browserClosed = true;
      await browser.close();
      process.exit(0);
    });
    
    // 无限等待，直到用户手动关闭
    while (!browserClosed) {
      await page.waitForTimeout(5000);
      // 检查页面是否仍然活跃
      if (page.isClosed()) {
        console.log('🔄 测试页面已关闭，退出测试');
        break;
      }
    }
    
  } catch (error) {
    console.error('❌ 测试启动失败:', error.message);
  } finally {
    if (!browserClosed) {
      console.log('🔄 关闭测试环境...');
      await browser.close();
    }
  }
}

// 处理Ctrl+C退出
process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

startManualTest();