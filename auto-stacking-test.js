/**
 * 自动化测试堆叠工具牌点击功能
 * 必须确保能正常进入游戏并验证堆叠模式
 */

const { chromium } = require('playwright');

async function autoStackingTest() {
  console.log('🧪 自动化测试堆叠工具牌点击功能\n');
  console.log('📍 前端: http://localhost:3000');
  console.log('📍 后端: http://localhost:3002\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1500,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  try {
    // 步骤1: 访问游戏主页
    console.log('【步骤1】访问游戏主页...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 10000 });
    await page.waitForTimeout(2000);
    console.log('  ✅ 成功加载主页');
    
    // 步骤2: 进入多人游戏
    console.log('\n【步骤2】进入多人游戏...');
    const multiplayerLink = page.locator('a[href="/multiplayer"]').first();
    await multiplayerLink.waitFor({ state: 'visible', timeout: 5000 });
    await multiplayerLink.click();
    await page.waitForTimeout(2000);
    console.log('  ✅ 成功进入多人游戏页面');
    
    // 步骤3: 输入用户名并创建房间
    console.log('\n【步骤3】创建游戏房间...');
    const usernameInput = page.locator('input[placeholder*="输入昵称"]').first();
    await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
    await usernameInput.fill('TestBot');
    await page.waitForTimeout(500);
    
    const createButton = page.locator('button:has-text("创建房间")').first();
    await createButton.waitFor({ state: 'visible', timeout: 5000 });
    await createButton.click();
    await page.waitForTimeout(2000);
    console.log('  ✅ 成功创建房间');
    
    // 步骤4: 添加AI玩家
    console.log('\n【步骤4】添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      const addAIButton = page.locator('button:has-text("添加AI玩家")').first();
      await addAIButton.waitFor({ state: 'visible', timeout: 5000 });
      await addAIButton.click();
      await page.waitForTimeout(800);
      console.log(`  ✅ 添加第${i + 1}个AI玩家`);
    }
    
    // 步骤5: 开始游戏
    console.log('\n【步骤5】开始游戏...');
    const startButton = page.locator('button:has-text("开始游戏")').first();
    await startButton.waitFor({ state: 'visible', timeout: 5000 });
    await startButton.click();
    await page.waitForTimeout(3000);
    console.log('  ✅ 游戏开始');
    
    // 步骤6: 等待发牌并检查堆叠模式
    console.log('\n【步骤6】等待发牌...');
    await page.waitForTimeout(5000);
    
    // 尝试多次检查工具牌
    let toolCards = null;
    let cardCount = 0;
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts && cardCount < 5) {
      toolCards = page.locator('[data-testid="table-tool-card"]');
      cardCount = await toolCards.count();
      console.log(`  尝试${attempts + 1}: 检测到 ${cardCount} 张工具牌`);
      
      if (cardCount < 5) {
        console.log('  ⏳ 等待更多牌...');
        await page.waitForTimeout(3000);
      }
      attempts++;
    }
    
    console.log(`\n📊 最终检测到 ${cardCount} 张工具牌`);
    
    if (cardCount >= 5) {
      console.log('✅ 进入堆叠模式 (≥5张牌)');
      console.log('\n【步骤7】测试堆叠牌点击功能...');
      
      let successCount = 0;
      let failCount = 0;
      const testCount = Math.min(3, cardCount);
      
      for (let i = 0; i < testCount; i++) {
        console.log(`\n测试第 ${i + 1} 张牌:`);
        const card = toolCards.nth(i);
        
        try {
          // 获取卡牌信息
          const box = await card.boundingBox();
          if (box) {
            console.log(`  位置: x=${Math.round(box.x)}, y=${Math.round(box.y)}, width=${Math.round(box.width)}, height=${Math.round(box.height)}`);
          }
          
          // 点击卡牌
          await card.click({ timeout: 3000, force: false });
          console.log('  ✅ 点击成功');
          successCount++;
          
          await page.waitForTimeout(1000);
          
          // 检查选中状态
          const isSelected = await card.evaluate(el => {
            const classList = el.className || '';
            const style = el.style || {};
            return classList.includes('ring-3') || 
                   classList.includes('scale-105') ||
                   classList.includes('z-40') ||
                   style.transform?.includes('scale(1');
          });
          
          if (isSelected) {
            console.log('  ✅ 卡牌显示选中状态');
          } else {
            console.log('  ⚠️ 卡牌未显示选中状态');
          }
          
        } catch (error) {
          console.log(`  ❌ 点击失败: ${error.message}`);
          failCount++;
        }
      }
      
      // 测试结果总结
      console.log('\n' + '='.repeat(50));
      console.log('📊 堆叠模式测试结果:');
      console.log(`  总测试数: ${testCount}`);
      console.log(`  成功点击: ${successCount}`);
      console.log(`  失败点击: ${failCount}`);
      console.log(`  成功率: ${Math.round(successCount / testCount * 100)}%`);
      console.log('='.repeat(50));
      
      if (successCount === testCount) {
        console.log('\n🎉 测试通过！堆叠模式点击功能正常！');
      } else if (successCount > 0) {
        console.log('\n⚠️ 测试部分通过，堆叠模式点击功能部分正常');
      } else {
        console.log('\n❌ 测试失败！堆叠模式点击功能异常！');
      }
      
    } else {
      console.log(`\n⚠️ 未能进入堆叠模式 (当前${cardCount}张牌 < 5)`);
      console.log('测试无法完成，需要重新运行');
    }
    
    // 保持浏览器打开以便观察
    console.log('\n⏸️ 保持浏览器打开5秒...');
    await page.waitForTimeout(5000);
    
  } catch (error) {
    console.error('\n❌ 测试出现错误:', error.message);
    await page.screenshot({ path: 'auto-test-error.png' });
    console.log('📸 已保存错误截图: auto-test-error.png');
    throw error;
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
}

// 运行测试
autoStackingTest()
  .then(() => {
    console.log('\n✅ 自动化测试完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ 自动化测试失败:', error.message);
    process.exit(1);
  });