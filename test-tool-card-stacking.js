const { chromium } = require('playwright');

async function testToolCardStacking() {
  console.log('🧪 开始测试桌面工具牌堆叠效果...');
  
  const browser = await chromium.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-web-security'],
    defaultViewport: null
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 } // 手机端视口
    });
    const page = await context.newPage();

    console.log('📱 设置手机端视口 (475x950)');
    console.log('🌐 导航到游戏首页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);

    console.log('🎮 尝试进入游戏...');
    
    // 查找并点击游戏模式按钮
    const gameButtons = await page.locator('button').all();
    for (const button of gameButtons) {
      const text = await button.textContent();
      if (text && (text.includes('对战') || text.includes('游戏') || text.includes('开始'))) {
        console.log(`🔘 找到游戏按钮: "${text}"`);
        await button.click();
        await page.waitForTimeout(2000);
        break;
      }
    }

    // 等待游戏界面加载
    console.log('⏳ 等待游戏界面加载...');
    await page.waitForTimeout(5000);

    // 查找桌面工具牌
    const tableToolCards = await page.locator('[data-testid="table-tool-card"]').all();
    console.log(`🎴 找到 ${tableToolCards.length} 张桌面工具牌`);

    if (tableToolCards.length > 4) {
      console.log('✅ 测试场景符合：超过4张工具牌，应该看到堆叠效果');
      console.log('👀 请观察桌面工具牌的显示效果：');
      console.log('   - 前4张应该正常间距显示');
      console.log('   - 第5-8张应该重叠堆叠显示');
      console.log('   - 总宽度不应超出桌面边界');
    } else {
      console.log(`⚠️  当前只有 ${tableToolCards.length} 张工具牌，无法测试堆叠效果`);
      console.log('💡 需要等待游戏进行，直到桌面有更多工具牌');
    }

    // 截图保存测试结果
    await page.screenshot({ 
      path: 'tool-card-stacking-test.png',
      fullPage: true 
    });
    console.log('📸 截图已保存到: tool-card-stacking-test.png');

    console.log('\n🎯 堆叠效果检查清单:');
    console.log('□ 工具牌数量 ≤ 4时：使用grid布局');
    console.log('□ 工具牌数量 > 4时：使用flex布局 + 堆叠');
    console.log('□ 前4张牌间距正常（8px）');
    console.log('□ 第5-8张牌重叠显示（负边距）');
    console.log('□ 总宽度不超出桌面边界（260px）');
    console.log('□ z-index层级正确，后面的牌可以被点击');

    // 保持浏览器开启用于手动验证
    console.log('\n✋ 浏览器保持开启，请手动验证堆叠效果...');
    console.log('💡 你可以检查以下内容:');
    console.log('   1. 打开开发者工具检查CSS样式');
    console.log('   2. 尝试点击重叠的工具牌确认可点击性');
    console.log('   3. 观察不同数量工具牌的显示效果');
    console.log('\n⌨️  按任意键继续...');
    
    // 等待用户输入
    process.stdin.resume();
    await new Promise(resolve => process.stdin.once('data', resolve));
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  } finally {
    await browser.close();
    console.log('🏁 测试完成');
    process.exit(0);
  }
}

testToolCardStacking();