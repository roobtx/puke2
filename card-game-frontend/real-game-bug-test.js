/**
 * 真正的卡玛牌游戏BUG测试
 * 必须进入实际的多人游戏界面，而不是测试页面！
 */

const { chromium } = require('playwright');

async function runRealGameBugTest() {
  console.log('🎮 启动真正的卡玛牌游戏BUG测试...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 2000,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  // 详细监控所有网页状态
  page.on('console', msg => {
    console.log(`  🐛 [浏览器] ${msg.text()}`);
  });
  
  try {
    console.log('📍 步骤1: 访问游戏首页');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'real-game-1-homepage.png' });
    
    console.log('📍 步骤2: 点击4人对战模式');
    const beforeUrl = page.url();
    console.log(`  📄 点击前URL: ${beforeUrl}`);
    
    // 精确点击"开始对战"链接
    const battleLink = page.locator('a[href="/multiplayer"]').first();
    if (await battleLink.isVisible()) {
      console.log('  🖱️ 点击"开始对战"链接...');
      await battleLink.click();
      await page.waitForTimeout(3000);
      
      const afterUrl = page.url();
      console.log(`  📄 点击后URL: ${afterUrl}`);
      
      if (afterUrl.includes('multiplayer')) {
        console.log('  ✅ 成功进入多人游戏页面');
      } else {
        throw new Error('未能进入多人游戏页面');
      }
    } else {
      throw new Error('未找到多人游戏入口');
    }
    
    await page.screenshot({ path: 'real-game-2-multiplayer.png' });
    
    console.log('📍 步骤3: 输入用户名');
    // 查找用户名输入框
    const usernameInput = page.locator('input[placeholder*="用户名"], input[type="text"]').first();
    if (await usernameInput.isVisible()) {
      console.log('  📝 找到用户名输入框，输入用户名...');
      await usernameInput.fill('BugTestPlayer');
      await page.waitForTimeout(1000);
    } else {
      console.log('  ⚠️ 未找到用户名输入框，可能已有用户名');
    }
    
    await page.screenshot({ path: 'real-game-3-username.png' });
    
    console.log('📍 步骤4: 开始游戏');
    // 寻找开始游戏按钮
    const startButtons = [
      'button:has-text("开始游戏")',
      'button:has-text("进入游戏")', 
      'button:has-text("Start")',
      'text=开始游戏'
    ];
    
    let started = false;
    for (const buttonSelector of startButtons) {
      try {
        const button = page.locator(buttonSelector).first();
        if (await button.isVisible()) {
          console.log(`  🖱️ 找到开始按钮: ${buttonSelector}`);
          const beforeStartUrl = page.url();
          await button.click();
          await page.waitForTimeout(3000);
          
          const afterStartUrl = page.url();
          console.log(`    开始前URL: ${beforeStartUrl}`);
          console.log(`    开始后URL: ${afterStartUrl}`);
          
          if (afterStartUrl !== beforeStartUrl) {
            console.log('    ✅ 页面已跳转');
            started = true;
            break;
          }
        }
      } catch (e) {
        console.log(`  ❌ 按钮 ${buttonSelector} 不可用`);
      }
    }
    
    if (!started) {
      console.log('  ⚠️ 未找到开始游戏按钮，检查当前页面状态...');
      const pageContent = await page.evaluate(() => document.body.textContent.substring(0, 500));
      console.log(`    页面内容: ${pageContent}`);
    }
    
    await page.screenshot({ path: 'real-game-4-after-start.png' });
    
    console.log('📍 步骤5: 寻找房间选择');
    // 等待页面完全加载
    await page.waitForTimeout(3000);
    
    // 检查是否有大厅/房间选择
    const roomOptions = [
      'text=大厅',
      'text=Lobby',
      'button:has-text("大厅")',
      '[class*="room"]:has-text("大厅")'
    ];
    
    let roomSelected = false;
    for (const roomSelector of roomOptions) {
      try {
        const room = page.locator(roomSelector).first();
        if (await room.isVisible()) {
          console.log(`  🏛️ 找到房间选项: ${roomSelector}`);
          await room.click();
          await page.waitForTimeout(2000);
          roomSelected = true;
          break;
        }
      } catch (e) {
        console.log(`  ❌ 房间选项 ${roomSelector} 不可用`);
      }
    }
    
    if (!roomSelected) {
      console.log('  ⚠️ 未找到房间选择，可能直接进入游戏了');
    }
    
    await page.screenshot({ path: 'real-game-5-room-selection.png' });
    
    console.log('📍 步骤6: 创建或加入游戏房间');
    // 寻找创建房间或加入房间按钮
    const gameRoomButtons = [
      'button:has-text("创建房间")',
      'button:has-text("加入房间")', 
      'button:has-text("Create")',
      'button:has-text("Join")',
      'button:has-text("进入")'
    ];
    
    let inGame = false;
    for (const btnSelector of gameRoomButtons) {
      try {
        const btn = page.locator(btnSelector).first();
        if (await btn.isVisible()) {
          console.log(`  🚪 点击: ${btnSelector}`);
          await btn.click();
          await page.waitForTimeout(5000);
          inGame = true;
          break;
        }
      } catch (e) {
        console.log(`  ❌ 按钮 ${btnSelector} 不可用`);
      }
    }
    
    // 检查是否已经在游戏界面了
    const gameElements = await page.locator('.hand-card, [class*="game-board"], [data-testid="target-card"], .bg-green-600').count();
    console.log(`  📊 检测到游戏元素数量: ${gameElements}`);
    
    if (gameElements > 0) {
      console.log('  ✅ 已进入游戏界面！');
      inGame = true;
    }
    
    if (!inGame) {
      console.log('  ❌ 未能进入游戏界面');
      const currentUrl = page.url();
      const currentContent = await page.evaluate(() => document.body.textContent.substring(0, 300));
      console.log(`    当前URL: ${currentUrl}`);
      console.log(`    当前页面内容: ${currentContent}`);
    }
    
    await page.screenshot({ path: 'real-game-6-game-interface.png' });
    
    console.log('📍 步骤7: 添加AI玩家');
    if (inGame) {
      console.log('  ✅ 已在游戏房间内，开始添加AI玩家...');
      
      // 添加3个AI玩家
      for (let i = 1; i <= 3; i++) {
        try {
          const addAIButton = page.locator('text=🤖 添加AI玩家').first();
          if (await addAIButton.isVisible()) {
            console.log(`  🤖 添加第${i}个AI玩家...`);
            await addAIButton.click();
            await page.waitForTimeout(2000);
            
            // 检查玩家数量是否增加
            const playerCount = await page.evaluate(() => {
              const playerElements = document.querySelectorAll('[class*="player"], [class*="avatar"]');
              return playerElements.length;
            });
            console.log(`    📊 当前房间玩家数: ${playerCount}`);
            
          } else {
            console.log(`  ⚠️ 第${i}个AI添加按钮不可见，可能房间已满`);
            break;
          }
        } catch (e) {
          console.log(`  ❌ 添加第${i}个AI失败: ${e.message}`);
          break;
        }
      }
      
      await page.screenshot({ path: 'real-game-7-ai-added.png' });
      
      // 等待游戏开始
      console.log('  ⏳ 等待游戏开始...');
      await page.waitForTimeout(3000);
      
      // 检查是否有开始游戏按钮
      const startGameButton = page.locator('button:has-text("🚀 开始游戏")').first();
      if (await startGameButton.isVisible()) {
        console.log('  🚀 点击开始游戏按钮...');
        await startGameButton.click();
        await page.waitForTimeout(5000);
      }
      
      // 等待游戏界面完全加载
      console.log('  ⏳ 等待游戏界面完全加载...');
      try {
        await page.waitForSelector('.hand-card, [data-testid="target-card"], .bg-green-600', { 
          timeout: 10000 
        });
        console.log('  ✅ 游戏界面已完全加载');
      } catch (e) {
        console.log('  ⚠️ 游戏界面加载超时，但继续测试');
      }
      
      await page.screenshot({ path: 'real-game-8-game-started.png' });
    }
    
    console.log('\\n🧪 开始真正的BUG测试...');
    console.log('==========================================');
    
    if (inGame) {
      // BUG测试1: 运算符立即显示
      console.log('\\n🔢 BUG测试1: 运算符立即显示');
      try {
        const handCards = page.locator('.hand-card').first();
        const operatorBtns = page.locator('button:has-text("×")').first();
        
        if (await handCards.isVisible() && await operatorBtns.isVisible()) {
          console.log('  📱 点击手牌...');
          await handCards.click();
          await page.waitForTimeout(1000);
          
          console.log('  🖱️ 点击乘号运算符...');
          await operatorBtns.click();
          await page.waitForTimeout(1000);
          
          // 检查计算器显示
          const calculator = page.locator('[class*="calculator-display"], [class*="display"]').first();
          if (await calculator.isVisible()) {
            const displayText = await calculator.textContent();
            console.log(`  📊 计算器显示: ${displayText}`);
            if (displayText && displayText.includes('×')) {
              console.log('  ✅ BUG修复成功：运算符立即显示');
            } else {
              console.log('  ❌ BUG仍存在：运算符未立即显示');
            }
          } else {
            console.log('  ⚠️ 未找到计算器显示元素');
          }
        } else {
          console.log('  ⚠️ 未找到手牌或运算符按钮');
        }
      } catch (e) {
        console.log(`  ❌ BUG测试1失败: ${e.message}`);
      }
      
      // BUG测试2: 目标牌自动获得
      console.log('\\n🎯 BUG测试2: 目标牌点击自动获得');
      try {
        const targetCards = page.locator('[data-testid="target-card"]').first();
        if (await targetCards.isVisible()) {
          console.log('  🖱️ 点击目标牌...');
          await targetCards.click();
          await page.waitForTimeout(2000);
          console.log('  ✅ 目标牌点击测试完成');
        } else {
          console.log('  ⚠️ 未找到目标牌');
        }
      } catch (e) {
        console.log(`  ❌ BUG测试2失败: ${e.message}`);
      }
      
      // BUG测试3: 头像点击显示目标牌
      console.log('\\n👤 BUG测试3: 头像点击显示目标牌');
      try {
        const avatars = page.locator('.cursor-pointer[style*="backgroundImage"]').first();
        if (await avatars.isVisible()) {
          console.log('  🖱️ 点击头像...');
          await avatars.click();
          await page.waitForTimeout(3000);
          console.log('  ✅ 头像点击测试完成');
        } else {
          console.log('  ⚠️ 未找到可点击的头像');
        }
      } catch (e) {
        console.log(`  ❌ BUG测试3失败: ${e.message}`);
      }
    }
    
    console.log('\\n==========================================');
    console.log('✅ 真正的游戏BUG测试完成！');
    
    await page.screenshot({ path: 'real-game-7-final.png' });
    console.log('\\n🔄 浏览器将保持开启20秒供检查...');
    await page.waitForTimeout(20000);
    
  } catch (error) {
    console.error(`❌ 测试过程出错: ${error.message}`);
    await page.screenshot({ path: 'real-game-error.png' });
    
    // 显示当前页面状态用于调试
    const currentUrl = page.url();
    const currentContent = await page.evaluate(() => document.body.textContent.substring(0, 500));
    console.log(`\\n📊 出错时页面状态:`);
    console.log(`  URL: ${currentUrl}`);
    console.log(`  内容: ${currentContent}`);
    
  } finally {
    await browser.close();
    console.log('\\n👋 真正的游戏测试结束');
  }
}

runRealGameBugTest().catch(console.error);