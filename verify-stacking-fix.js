/**
 * 验证堆叠工具牌点击修复
 * 自动进入游戏并测试堆叠模式下的点击功能
 */

const { chromium } = require('playwright');

async function verifyStackingFix() {
  console.log('🧪 验证堆叠工具牌点击修复\n');
  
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
    // 访问前端（注意端口可能是3001或3003）
    console.log('📍 访问游戏页面...');
    let connected = false;
    for (const port of [3001, 3003, 3000]) {
      try {
        await page.goto(`http://localhost:${port}`, { timeout: 5000 });
        console.log(`  ✅ 成功连接到端口 ${port}`);
        connected = true;
        break;
      } catch (e) {
        console.log(`  ⚠️ 端口 ${port} 连接失败`);
      }
    }
    
    if (!connected) {
      throw new Error('无法连接到前端服务');
    }
    
    await page.waitForTimeout(2000);
    
    // 进入多人游戏
    console.log('\n🎮 进入多人游戏...');
    const multiplayerLink = page.locator('a[href="/multiplayer"]').first();
    if (await multiplayerLink.isVisible()) {
      await multiplayerLink.click();
      await page.waitForTimeout(2000);
    }
    
    // 输入用户名
    console.log('👤 创建游戏房间...');
    const usernameInput = page.locator('input[placeholder*="输入昵称"]').first();
    if (await usernameInput.isVisible()) {
      await usernameInput.fill('TestPlayer');
      await page.waitForTimeout(500);
      
      const createButton = page.locator('button:has-text("创建房间")').first();
      if (await createButton.isVisible()) {
        await createButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // 添加AI玩家
    console.log('🤖 添加3个AI玩家...');
    for (let i = 0; i < 3; i++) {
      const addAIButton = page.locator('button:has-text("添加AI玩家")').first();
      if (await addAIButton.isVisible()) {
        await addAIButton.click();
        await page.waitForTimeout(500);
      }
    }
    
    // 开始游戏
    console.log('🚀 开始游戏...');
    const startButton = page.locator('button:has-text("开始游戏")').first();
    if (await startButton.isVisible()) {
      await startButton.click();
      await page.waitForTimeout(3000);
    }
    
    // 等待游戏加载
    console.log('\n⏳ 等待游戏加载和发牌...');
    await page.waitForTimeout(5000);
    
    // 测试工具牌点击
    console.log('\n🔍 检测堆叠模式...');
    const toolCards = page.locator('[data-testid="table-tool-card"]');
    const cardCount = await toolCards.count();
    console.log(`  📊 桌面上有 ${cardCount} 张工具牌`);
    
    if (cardCount >= 5) {
      console.log('\n✅ 检测到堆叠模式 (≥5张牌)');
      console.log('🖱️ 测试堆叠牌的点击功能...\n');
      
      // 测试点击多张牌
      const testCount = Math.min(3, cardCount);
      let successCount = 0;
      
      for (let i = 0; i < testCount; i++) {
        console.log(`  测试第 ${i + 1} 张牌:`);
        const card = toolCards.nth(i);
        
        try {
          // 获取卡牌位置信息
          const box = await card.boundingBox();
          if (box) {
            console.log(`    位置: x=${Math.round(box.x)}, y=${Math.round(box.y)}`);
          }
          
          // 尝试点击
          await card.click({ timeout: 2000 });
          console.log(`    ✅ 点击成功`);
          successCount++;
          
          await page.waitForTimeout(1000);
          
          // 检查是否被选中
          const isSelected = await card.evaluate(el => {
            const classList = el.className;
            return classList.includes('ring-3') || 
                   classList.includes('scale-105') ||
                   classList.includes('z-40');
          });
          
          if (isSelected) {
            console.log(`    ✅ 卡牌已被选中`);
          } else {
            console.log(`    ⚠️ 卡牌未显示选中状态`);
          }
          
        } catch (error) {
          console.log(`    ❌ 点击失败: ${error.message}`);
        }
        
        console.log('');
      }
      
      // 总结测试结果
      console.log('📊 测试结果总结:');
      console.log(`  - 测试牌数: ${testCount}`);
      console.log(`  - 成功点击: ${successCount}`);
      console.log(`  - 成功率: ${Math.round(successCount / testCount * 100)}%`);
      
      if (successCount === testCount) {
        console.log('\n🎉 堆叠模式点击功能正常！');
      } else if (successCount > 0) {
        console.log('\n⚠️ 堆叠模式点击功能部分正常');
      } else {
        console.log('\n❌ 堆叠模式点击功能异常');
      }
      
    } else if (cardCount > 0) {
      console.log(`⚠️ 非堆叠模式 (${cardCount}张牌 < 5)，无法测试堆叠点击`);
      console.log('💡 提示: 可以尝试重新运行测试');
    } else {
      console.log('❌ 未检测到工具牌');
    }
    
    // 保持浏览器打开以便手动验证
    console.log('\n⏸️ 浏览器将保持打开10秒以便手动验证...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('\n❌ 测试出错:', error.message);
    await page.screenshot({ path: 'stacking-test-error.png' });
    console.log('  📸 已保存错误截图: stacking-test-error.png');
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
}

// 运行测试
verifyStackingFix().catch(console.error);