/**
 * 手动测试启动器 - 使用正确的475x950视口配置
 */

const { chromium } = require('playwright');

async function startManualTest() {
  console.log('📱 启动手动测试环境 (475x950竖屏)...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 100  // 稍微慢一点，方便手动操作
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }, // 项目标准竖屏比例
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max; U; CPU OS 16_0 like Mac OS X) AppleWebKit/602.1.50 (KHTML, like Gecko) Version/10.0 Mobile/14A5297c Safari/602.1'
  });
  
  const page = await context.newPage();
  
  try {
    console.log('📍 访问游戏主页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);
    
    console.log('✅ 手动测试环境已准备就绪！');
    console.log('🎮 您现在可以手动测试以下功能：');
    console.log('   1. 右下角红色X取消按钮');
    console.log('   2. 计算器显示框（手牌上方）');
    console.log('   3. 紫色括号按钮');
    console.log('   4. 王牌选择器（2-9数字）');
    console.log('   5. 目标牌渐隐效果');
    console.log('   6. Settings表配置（入场费1-6币）');
    console.log('\n🔄 按 Ctrl+C 退出测试');
    
    // 保持浏览器打开，让用户手动测试
    await page.waitForTimeout(300000); // 5分钟后自动关闭
    
  } catch (error) {
    console.error('❌ 测试启动失败:', error.message);
  } finally {
    console.log('🔄 关闭测试环境...');
    await browser.close();
  }
}

// 处理Ctrl+C退出
process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

startManualTest();