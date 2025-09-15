/**
 * 测试新的堆叠布局实现
 * 验证堆叠模式下工具牌点击功能
 */

const { chromium } = require('playwright');

async function testNewStacking() {
  console.log('🧪 测试新的堆叠布局实现\n');
  console.log('📍 前端: http://localhost:3000');
  console.log('📍 后端: http://localhost:3002');
  console.log('📍 WebSocket: http://localhost:3003\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  try {
    // 访问游戏
    console.log('【步骤1】访问游戏主页...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    console.log('  ✅ 游戏主页加载成功');
    
    // 进入多人游戏
    console.log('\n【步骤2】进入多人游戏...');
    const multiplayerLink = page.locator('a[href="/multiplayer"]').first();
    await multiplayerLink.click();
    await page.waitForTimeout(2000);
    console.log('  ✅ 进入多人游戏页面');
    
    // 创建房间
    console.log('\n【步骤3】创建游戏房间...');
    const usernameInput = page.locator('input[placeholder*="输入昵称"]').first();
    await usernameInput.fill('StackTest');
    await page.waitForTimeout(500);
    
    const createButton = page.locator('button:has-text("创建房间")').first();
    await createButton.click();
    await page.waitForTimeout(2000);
    console.log('  ✅ 房间创建成功');
    
    // 添加AI
    console.log('\n【步骤4】添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      const addAIButton = page.locator('button:has-text("添加AI玩家")').first();
      await addAIButton.click();
      await page.waitForTimeout(800);
    }
    console.log('  ✅ 添加3个AI玩家');
    
    // 开始游戏
    console.log('\n【步骤5】开始游戏...');
    const startButton = page.locator('button:has-text("开始游戏")').first();
    await startButton.click();
    await page.waitForTimeout(5000);
    console.log('  ✅ 游戏开始');
    
    // 检查堆叠模式
    console.log('\n【步骤6】检查堆叠模式...');
    let toolCards = page.locator('[data-testid="table-tool-card"]');
    let cardCount = await toolCards.count();
    
    // 等待更多牌
    let attempts = 0;
    while (cardCount < 5 && attempts < 15) {
      console.log(`  当前${cardCount}张牌，等待更多...`);
      await page.waitForTimeout(3000);
      toolCards = page.locator('[data-testid="table-tool-card"]');
      cardCount = await toolCards.count();
      attempts++;
    }
    
    console.log(`\n📊 桌面上有 ${cardCount} 张工具牌`);
    
    if (cardCount >= 5) {
      console.log('✅ 堆叠模式激活 (≥5张牌)');
      console.log('\n【步骤7】测试点击功能...');
      
      let successCount = 0;
      const testCount = Math.min(3, cardCount);
      
      for (let i = 0; i < testCount; i++) {
        console.log(`\n测试第 ${i + 1} 张牌:`);
        const card = toolCards.nth(i);
        
        try {
          // 获取位置
          const box = await card.boundingBox();
          if (box) {
            console.log(`  位置: x=${Math.round(box.x)}, y=${Math.round(box.y)}`);
          }
          
          // 点击测试
          await card.click({ force: false, timeout: 2000 });
          console.log('  ✅ 点击成功');
          successCount++;
          
          await page.waitForTimeout(1000);
          
          // 检查选中状态
          const classes = await card.getAttribute('class') || '';
          const style = await card.getAttribute('style') || '';
          const isSelected = classes.includes('ring-') || style.includes('z-index: 100');
          
          if (isSelected) {
            console.log('  ✅ 显示选中状态');
          } else {
            console.log('  ⚠️ 未显示选中状态');
          }
          
        } catch (error) {
          console.log(`  ❌ 点击失败: ${error.message}`);
        }
      }
      
      // 结果总结
      console.log('\n' + '='.repeat(50));
      console.log('📊 测试结果:');
      console.log(`  测试数量: ${testCount}`);
      console.log(`  成功点击: ${successCount}`);
      console.log(`  成功率: ${Math.round(successCount / testCount * 100)}%`);
      
      if (successCount === testCount) {
        console.log('\n🎉 测试通过！堆叠模式点击正常！');
      } else {
        console.log('\n⚠️ 测试部分通过');
      }
      console.log('='.repeat(50));
      
    } else {
      console.log(`⚠️ 未进入堆叠模式 (${cardCount}张 < 5)`);
    }
    
    // 保持浏览器
    console.log('\n⏸️ 保持浏览器打开10秒...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('\n❌ 测试错误:', error.message);
    await page.screenshot({ path: 'stacking-test-error.png' });
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
}

// 运行测试
testNewStacking().catch(console.error);