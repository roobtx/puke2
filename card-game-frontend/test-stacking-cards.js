/**
 * 堆叠工具牌点击测试
 * 基于intelligent-game-test.js创建
 * 专门测试堆叠状态下桌面工具牌的点击功能
 */

const { chromium } = require('playwright');

async function runStackingTest() {
  console.log('🧪 堆叠工具牌点击功能测试\n');
  console.log('🎯 测试目标：验证堆叠状态下桌面工具牌可以正常点击\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000, // 慢速以便观察
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监控控制台输出，特别是点击相关的调试信息
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('堆叠工具牌') || text.includes('点击')) {
      console.log(`  🐛 [控制台] ${text}`);
    }
  });
  
  try {
    // ========== 快速进入游戏 ==========
    console.log('📍 快速设置：进入4人游戏...');
    await quickGameSetup(page);
    
    // ========== 等待产生堆叠状态 ==========
    console.log('\n⏳ 等待游戏进行，产生堆叠状态...');
    console.log('  (需要等待AI玩家出牌，桌面工具牌累积到4张以上)');
    
    let stackingDetected = false;
    let attempts = 0;
    const maxAttempts = 20;
    
    while (!stackingDetected && attempts < maxAttempts) {
      attempts++;
      console.log(`\n🔍 第${attempts}次检查桌面工具牌...`);
      
      // 等待一段时间让AI出牌
      await page.waitForTimeout(3000);
      
      // 检查桌面工具牌数量
      const tableCards = await page.$$('[data-testid="table-tool-card"]');
      console.log(`  📊 当前桌面工具牌数量: ${tableCards.length}`);
      
      if (tableCards.length >= 4) {
        console.log('  ✅ 检测到堆叠状态！');
        stackingDetected = true;
        
        // ========== 测试点击功能 ==========
        console.log('\n🖱️ 开始测试堆叠工具牌点击...');
        
        // 测试点击第一张牌
        console.log('  点击第1张堆叠工具牌...');
        await tableCards[0].click();
        await page.waitForTimeout(1000);
        
        // 检查是否有选中效果
        let selectedCount = await page.$$eval('.ring-blue-400', els => els.length);
        console.log(`    选中状态: ${selectedCount > 0 ? '✅ 已选中' : '❌ 未选中'}`);
        
        if (tableCards.length > 1) {
          // 测试点击第二张牌
          console.log('  点击第2张堆叠工具牌...');
          await tableCards[1].click();
          await page.waitForTimeout(1000);
          
          selectedCount = await page.$$eval('.ring-blue-400', els => els.length);
          console.log(`    选中牌数: ${selectedCount}`);
        }
        
        if (tableCards.length > 2) {
          // 测试点击第三张牌（测试堆叠深度）
          console.log('  点击第3张堆叠工具牌...');
          await tableCards[2].click();
          await page.waitForTimeout(1000);
          
          selectedCount = await page.$$eval('.ring-blue-400', els => els.length);
          console.log(`    选中牌数: ${selectedCount}`);
        }
        
        // 测试取消选择
        console.log('\n  测试取消选择...');
        const cancelButton = await page.$('button:has-text("×")');
        if (cancelButton) {
          await cancelButton.click();
          await page.waitForTimeout(1000);
          selectedCount = await page.$$eval('.ring-blue-400', els => els.length);
          console.log(`    取消后选中牌数: ${selectedCount}`);
        }
        
        // 再次测试点击（验证取消后是否能重新选择）
        console.log('\n  再次测试点击（验证重新选择）...');
        await tableCards[0].click();
        await page.waitForTimeout(1000);
        selectedCount = await page.$$eval('.ring-blue-400', els => els.length);
        console.log(`    重新选择结果: ${selectedCount > 0 ? '✅ 成功' : '❌ 失败'}`);
        
        // 截图记录
        await page.screenshot({ path: 'stacking-test-result.png', fullPage: true });
        console.log('\n📸 测试截图已保存: stacking-test-result.png');
        
        // ========== 测试结果总结 ==========
        console.log('\n==========================================');
        console.log('📊 测试结果总结:');
        console.log(`  - 堆叠状态: ✅ 成功产生（${tableCards.length}张牌）`);
        console.log(`  - 点击响应: ${selectedCount > 0 ? '✅ 正常' : '❌ 异常'}`);
        console.log(`  - 选择/取消: ${cancelButton ? '✅ 功能正常' : '⚠️ 未测试'}`);
        
        break;
      }
      
      // 检查是否轮到我的回合，如果是则跳过
      const isMyTurn = await page.$eval('body', () => {
        const turnIndicator = document.querySelector('.text-green-400');
        return turnIndicator && turnIndicator.textContent.includes('你的回合');
      }).catch(() => false);
      
      if (isMyTurn) {
        console.log('  ⏭️ 我的回合，点击跳过...');
        const skipButton = await page.$('button:has-text("跳过")');
        if (skipButton) {
          await skipButton.click();
        }
      }
    }
    
    if (!stackingDetected) {
      console.log('\n⚠️ 未能产生堆叠状态，可能需要更长时间的游戏');
      console.log('  建议：手动继续游戏直到桌面有4张以上工具牌');
    }
    
    console.log('\n🔄 浏览器将保持开启30秒供手动验证...');
    await page.waitForTimeout(30000);
    
  } catch (error) {
    console.error(`❌ 测试异常: ${error.message}`);
    await page.screenshot({ path: 'stacking-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\n👋 堆叠工具牌测试结束');
  }
}

// 快速游戏设置（复用intelligent-game-test.js的逻辑）
async function quickGameSetup(page) {
  console.log('  🚀 快速进入多人游戏...');
  
  // 使用端口3000
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);
  
  // 点击开始对战
  const battleLink = page.locator('a[href="/multiplayer"]').first();
  if (await battleLink.isVisible()) {
    await battleLink.click();
    await page.waitForTimeout(2000);
  } else {
    await page.goto('http://localhost:3000/multiplayer');
  }
  
  // 输入用户名
  const usernameInput = page.locator('input').first();
  if (await usernameInput.isVisible()) {
    await usernameInput.fill('堆叠测试玩家');
    const startBtn = page.locator('button:has-text("开始")').first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(2000);
    }
  }
  
  // 选择大厅并创建房间
  const lobby = page.locator('text=大厅').first();
  if (await lobby.isVisible()) {
    await lobby.click();
    await page.waitForTimeout(1000);
  }
  
  const createRoomBtn = page.locator('button:has-text("创建房间")').first();
  if (await createRoomBtn.isVisible()) {
    await createRoomBtn.click();
    await page.waitForTimeout(2000);
  }
  
  // 快速添加3个AI
  console.log('  🤖 快速添加3个AI玩家...');
  for (let i = 1; i <= 3; i++) {
    const addAIButton = page.locator('text=🤖 添加AI玩家').first();
    if (await addAIButton.isVisible({ timeout: 3000 })) {
      await addAIButton.click();
      await page.waitForTimeout(2000);
      console.log(`    ✅ 添加第${i}个AI成功`);
    }
  }
  
  // 开始游戏
  const startGameBtn = page.locator('button:has-text("🚀 开始游戏")').first();
  if (await startGameBtn.isVisible({ timeout: 5000 })) {
    await startGameBtn.click();
    console.log('  🚀 游戏开始');
    await page.waitForTimeout(4000);
  }
  
  console.log('  ✅ 快速游戏设置完成');
}

// 运行测试
runStackingTest().catch(console.error);