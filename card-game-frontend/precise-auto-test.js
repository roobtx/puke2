/**
 * 精确版自动化测试 - 正确处理游戏流程
 */

const { chromium } = require('playwright');

async function runPreciseTest() {
  console.log('🎮 启动精确自动化测试...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1500, // 慢一点以便观察
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 启用控制台日志
  page.on('console', msg => {
    if (msg.text().includes('DEBUG')) {
      console.log('  🐛', msg.text());
    }
  });
  
  try {
    // 步骤1: 访问主页
    console.log('📍 步骤1: 访问游戏主页');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-1-homepage.png' });
    
    // 步骤2: 查找并点击4人对战模式
    console.log('🎯 步骤2: 进入4人对战模式');
    
    // 先尝试查看页面上有什么内容
    const pageContent = await page.evaluate(() => {
      const elements = [];
      document.querySelectorAll('button, a, div[onclick], [role="button"]').forEach(el => {
        if (el.textContent && el.textContent.trim()) {
          elements.push({
            tag: el.tagName,
            text: el.textContent.trim().substring(0, 50),
            class: el.className
          });
        }
      });
      return elements;
    });
    
    console.log('  📋 页面可点击元素:', pageContent);
    
    // 尝试点击4人对战相关的元素
    let foundMultiplayer = false;
    const multiplayerTexts = ['4人对战', '多人游戏', '对战模式', 'Multiplayer', '多人'];
    
    for (const text of multiplayerTexts) {
      try {
        const element = page.locator(`text="${text}"`).first();
        if (await element.count() > 0) {
          console.log(`  ✅ 找到元素: ${text}`);
          await element.click();
          foundMultiplayer = true;
          break;
        }
      } catch (e) {
        // 继续尝试
      }
    }
    
    if (!foundMultiplayer) {
      console.log('  ⚠️ 未找到4人对战按钮，直接导航到多人游戏页面');
      await page.goto('http://localhost:3000/multiplayer');
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-2-multiplayer.png' });
    
    // 步骤3: 输入用户名
    console.log('👤 步骤3: 输入用户名');
    
    // 查找输入框
    const input = page.locator('input').first();
    if (await input.count() > 0) {
      await input.click();
      await input.fill('TestPlayer');
      console.log('  ✅ 用户名已输入');
      await page.waitForTimeout(1000);
    }
    
    // 步骤4: 点击开始按钮
    console.log('▶️ 步骤4: 点击开始按钮');
    
    const startButton = page.locator('button').filter({ hasText: /开始|Start|进入|Enter/i }).first();
    if (await startButton.count() > 0) {
      await startButton.click();
      console.log('  ✅ 点击了开始按钮');
      await page.waitForTimeout(3000);
    }
    
    await page.screenshot({ path: 'test-3-after-start.png' });
    
    // 步骤5: 选择大厅
    console.log('🏛️ 步骤5: 选择大厅房间');
    
    // 等待房间列表加载
    await page.waitForTimeout(2000);
    
    // 查看当前页面内容
    const roomContent = await page.evaluate(() => {
      const elements = [];
      document.querySelectorAll('*').forEach(el => {
        const text = el.textContent?.trim();
        if (text && (text.includes('大厅') || text.includes('Lobby') || text.includes('房间'))) {
          elements.push({
            tag: el.tagName,
            text: text.substring(0, 100),
            class: el.className
          });
        }
      });
      return elements;
    });
    
    console.log('  📋 房间相关元素:', roomContent.slice(0, 5));
    
    // 尝试点击大厅
    const lobbySelectors = [
      'text=大厅',
      'text=Lobby',
      'button:has-text("大厅")',
      'div:has-text("大厅")',
      '[class*="room"]:has-text("大厅")',
      '[class*="lobby"]'
    ];
    
    let foundLobby = false;
    for (const selector of lobbySelectors) {
      try {
        const element = page.locator(selector).first();
        if (await element.count() > 0) {
          const elementText = await element.textContent();
          console.log(`  ✅ 找到大厅元素: ${elementText}`);
          await element.click();
          foundLobby = true;
          break;
        }
      } catch (e) {
        // 继续尝试
      }
    }
    
    if (!foundLobby) {
      console.log('  ⚠️ 未找到大厅选项，尝试点击第一个可用房间');
      const firstRoom = page.locator('[class*="room"], [class*="card"], .cursor-pointer').first();
      if (await firstRoom.count() > 0) {
        await firstRoom.click();
      }
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'test-4-lobby-selected.png' });
    
    // 步骤6: 创建或加入房间
    console.log('🚪 步骤6: 创建或加入房间');
    
    // 查找创建房间或加入房间按钮
    const roomActions = [
      'button:has-text("创建房间")',
      'button:has-text("加入房间")',
      'button:has-text("Create")',
      'button:has-text("Join")',
      'button:has-text("进入")'
    ];
    
    for (const selector of roomActions) {
      try {
        const element = page.locator(selector).first();
        if (await element.count() > 0) {
          const buttonText = await element.textContent();
          console.log(`  ✅ 点击按钮: ${buttonText}`);
          await element.click();
          break;
        }
      } catch (e) {
        // 继续尝试
      }
    }
    
    await page.waitForTimeout(5000);
    await page.screenshot({ path: 'test-5-in-game.png' });
    
    // 步骤7: 等待游戏开始
    console.log('⏳ 步骤7: 等待游戏界面加载');
    
    try {
      // 等待游戏元素出现
      await page.waitForSelector('.hand-card, .game-board, [class*="card"], .bg-green-600', { 
        timeout: 10000 
      });
      console.log('  ✅ 游戏界面已加载');
    } catch (e) {
      console.log('  ⚠️ 游戏界面加载超时，但继续测试');
    }
    
    await page.screenshot({ path: 'test-6-game-started.png' });
    
    // 测试BUG修复
    console.log('\n🧪 开始测试BUG修复功能...\n');
    
    // 测试1: 运算符显示
    console.log('🔢 测试1: 运算符立即显示');
    try {
      const cards = page.locator('.hand-card, [class*="card"]:not([class*="target"])');
      if (await cards.count() >= 2) {
        await cards.first().click();
        await page.waitForTimeout(1000);
        
        const multiplyBtn = page.locator('button:has-text("×")').first();
        if (await multiplyBtn.count() > 0) {
          await multiplyBtn.click();
          console.log('  ✅ 点击了乘号');
          await page.waitForTimeout(1000);
        }
        
        await cards.nth(1).click();
        await page.waitForTimeout(1000);
        console.log('  ✅ 完成表达式输入');
      }
    } catch (e) {
      console.log('  ⚠️ 运算符测试失败:', e.message);
    }
    
    // 测试2: 目标牌点击
    console.log('\n🎯 测试2: 目标牌自动获得');
    try {
      const targetCard = page.locator('[data-testid="target-card"], [class*="target"]').first();
      if (await targetCard.count() > 0) {
        await targetCard.click();
        await page.waitForTimeout(2000);
        console.log('  ✅ 点击了目标牌');
      }
    } catch (e) {
      console.log('  ⚠️ 目标牌测试失败:', e.message);
    }
    
    // 测试3: 头像点击
    console.log('\n👤 测试3: 头像点击显示目标牌');
    try {
      const avatar = page.locator('.cursor-pointer[style*="backgroundImage"], .rounded-full.cursor-pointer').first();
      if (await avatar.count() > 0) {
        await avatar.click();
        await page.waitForTimeout(1000);
        console.log('  ✅ 点击了玩家头像');
        
        // 检查目标牌是否显示
        const targetCards = await page.locator('.target-card-fade:visible').count();
        console.log(`  📊 显示的目标牌数量: ${targetCards}`);
        
        // 等待自动隐藏
        await page.waitForTimeout(2500);
        const hiddenCards = await page.locator('.target-card-fade:visible').count();
        console.log(`  📊 2.5秒后目标牌数量: ${hiddenCards}`);
      }
    } catch (e) {
      console.log('  ⚠️ 头像测试失败:', e.message);
    }
    
    console.log('\n✅ 测试完成！');
    console.log('📸 截图已保存到 test-*.png');
    console.log('🔄 浏览器将保持开启15秒供手动检查...\n');
    
    await page.waitForTimeout(15000);
    
  } catch (error) {
    console.error('❌ 测试过程出错:', error.message);
    await page.screenshot({ path: 'test-error.png' });
  } finally {
    await browser.close();
    console.log('👋 测试结束');
  }
}

// 运行测试
runPreciseTest().catch(console.error);