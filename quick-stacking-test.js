/**
 * 快速桌面工具牌堆叠效果测试
 * 
 * 目标：测试当桌面工具牌 > 4张时的堆叠显示效果
 */

const { chromium } = require('playwright');

async function quickStackingTest() {
  console.log('🧪 桌面工具牌堆叠效果测试\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  try {
    // 进入游戏首页
    console.log('📍 导航到游戏首页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);

    // 进入4人对战模式
    console.log('🎮 进入4人对战模式...');
    await page.click('button:has-text("4人对战")');
    await page.waitForTimeout(2000);

    // 创建房间
    console.log('🏠 创建房间...');
    await page.click('button:has-text("创建房间")');
    await page.waitForTimeout(2000);

    // 添加AI玩家
    console.log('🤖 添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      await page.click('button:has-text("添加AI")');
      await page.waitForTimeout(1000);
    }

    // 开始游戏
    console.log('🚀 开始游戏...');
    await page.click('button:has-text("开始游戏")');
    await page.waitForTimeout(5000);

    // 让游戏进行几个回合以积累桌面工具牌
    console.log('⏳ 等待游戏进行，积累桌面工具牌...');
    
    let round = 1;
    while (round <= 10) {
      console.log(`\n🎮 回合 ${round} - 检查桌面工具牌数量`);
      
      // 检查桌面工具牌数量
      const tableToolCards = await page.locator('[data-testid="table-tool-card"]').count();
      console.log(`🎴 桌面工具牌数量: ${tableToolCards}`);
      
      if (tableToolCards > 4) {
        console.log('✅ 找到超过4张桌面工具牌！开始检查堆叠效果...');
        
        // 截图保存
        await page.screenshot({ 
          path: `stacking-test-${tableToolCards}-cards.png`,
          fullPage: true 
        });
        console.log(`📸 截图已保存: stacking-test-${tableToolCards}-cards.png`);
        
        // 检查CSS布局
        const tableContainer = await page.locator('[data-testid="table-tool-card"]').first().locator('..');
        const containerClass = await tableContainer.getAttribute('class');
        console.log(`📏 容器CSS类: ${containerClass}`);
        
        if (containerClass && containerClass.includes('flex')) {
          console.log('✅ 检测到flex布局 - 堆叠效果已激活');
        } else if (containerClass && containerClass.includes('grid')) {
          console.log('📱 检测到grid布局 - 常规显示模式');
        }
        
        // 检查z-index和重叠效果
        for (let i = 0; i < Math.min(tableToolCards, 8); i++) {
          const card = await page.locator('[data-testid="table-tool-card"]').nth(i);
          const cardStyle = await card.getAttribute('style');
          if (cardStyle && cardStyle.includes('zIndex')) {
            console.log(`🎴 卡片${i+1} z-index样式: ${cardStyle.match(/zIndex:\s*\d+/)?.[0] || '未找到'}`);
          }
        }
        
        console.log('\n🎯 堆叠效果验证完成！');
        break;
      }
      
      // 尝试快进游戏（跳过当前玩家回合）
      if (await page.locator('button:has-text("跳过")').isVisible()) {
        await page.click('button:has-text("跳过")');
        console.log('⏭️  跳过当前回合');
        await page.waitForTimeout(2000);
      } else {
        // 等待AI行动
        console.log('🤖 等待AI行动...');
        await page.waitForTimeout(3000);
      }
      
      round++;
    }
    
    if (round > 10) {
      console.log('⚠️  游戏进行了10个回合，仍未积累足够的桌面工具牌');
      console.log('💡 可能需要手动操作来产生更多桌面工具牌');
    }

    // 保持浏览器开启以便手动检查
    console.log('\n✋ 浏览器保持开启，可以手动检查堆叠效果...');
    console.log('💡 检查要点：');
    console.log('   1. 桌面工具牌数量 > 4时，是否使用flex布局');
    console.log('   2. 前4张牌是否正常间距显示');
    console.log('   3. 第5-8张牌是否重叠堆叠显示');
    console.log('   4. 总宽度是否在桌面边界内');
    console.log('   5. 重叠牌是否可以正常点击');
    console.log('\n⌨️  按Enter键结束测试...');
    
    // 等待用户输入
    process.stdin.resume();
    await new Promise(resolve => process.stdin.once('data', resolve));
    
  } catch (error) {
    console.error('❌ 测试出错:', error);
  } finally {
    await browser.close();
    console.log('🏁 测试结束');
  }
}

// 运行测试
quickStackingTest();