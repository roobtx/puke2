const { chromium } = require('playwright');

(async () => {
  console.log('🧪 快速测试堆叠工具牌点击\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500
  });
  
  const page = await browser.newPage();
  page.setViewportSize({ width: 475, height: 950 });
  
  try {
    // 直接访问已经在运行的游戏
    console.log('📍 访问游戏页面...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    
    // 检查是否已经在游戏中
    const inGame = await page.$('[data-testid="table-tool-card"]');
    if (inGame) {
      console.log('✅ 已经在游戏中');
      
      // 检查桌面工具牌
      const tableCards = await page.$$('[data-testid="table-tool-card"]');
      console.log(`📊 桌面有 ${tableCards.length} 张工具牌`);
      
      if (tableCards.length >= 5) {
        console.log('✅ 检测到堆叠状态（≥5张）！\n');
        
        // 测试点击第一张牌
        console.log('🖱️ 点击第一张堆叠工具牌...');
        await tableCards[0].click();
        await page.waitForTimeout(1500);
        
        // 检查选中状态
        const selected1 = await page.$$('.ring-blue-400, .ring-3');
        console.log(`  结果: ${selected1.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
        
        if (tableCards.length > 1) {
          // 测试点击第二张牌
          console.log('\n🖱️ 点击第二张堆叠工具牌...');
          await tableCards[1].click();
          await page.waitForTimeout(1500);
          
          const selected2 = await page.$$('.ring-blue-400, .ring-3');
          console.log(`  结果: ${selected2.length > 0 ? '✅ 成功选中！' : '❌ 未选中'}`);
        }
        
        // 最终判断
        console.log('\n' + '='.repeat(40));
        if (selected1.length > 0) {
          console.log('🎉 堆叠工具牌点击功能已修复！');
        } else {
          console.log('❌ 堆叠工具牌点击问题仍然存在');
        }
      } else if (tableCards.length === 4) {
        console.log('📝 只有4张工具牌，不是堆叠状态（需要≥5张）');
        console.log('✅ 堆叠条件正确：5张才开始堆叠');
      } else {
        console.log(`⚠️ 只有 ${tableCards.length} 张工具牌，未达到堆叠状态`);
      }
    } else {
      console.log('⚠️ 不在游戏中，请先进入游戏');
    }
    
    // 截图
    await page.screenshot({ path: 'quick-test-result.png', fullPage: true });
    console.log('\n📸 截图已保存: quick-test-result.png');
    
    console.log('\n⏸️ 保持浏览器打开10秒...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ 测试错误:', error.message);
  } finally {
    await browser.close();
    console.log('\n✅ 测试完成');
  }
})();