const { chromium } = require('playwright');

async function testNewRound() {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 200
  });

  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });

  const page = await context.newPage();

  try {
    console.log('🎮 启动新一轮发牌测试...');

    // 导航到游戏页面
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);
    console.log('✅ 页面加载成功');

    // 找到并点击大厅房间按钮
    console.log('🏠 进入大厅房间...');
    const lobbyButton = await page.locator('button:has-text("大厅"), .room-card:has-text("大厅")').first();
    if (await lobbyButton.count() > 0) {
      await lobbyButton.click();
      console.log('✅ 点击大厅房间');
      await page.waitForTimeout(1000);
    }

    // 查找并输入房间号
    console.log('🔑 输入房间号...');
    const roomInput = await page.locator('input[placeholder*="房间"], input[type="text"]').first();
    if (await roomInput.count() > 0) {
      await roomInput.fill('TEST' + Math.floor(Math.random() * 1000));
      console.log('✅ 输入房间号');
      await page.waitForTimeout(500);
    }

    // 点击加入按钮
    console.log('🎮 加入房间...');
    const joinButton = await page.locator('button:has-text("加入"), button:has-text("创建")').first();
    if (await joinButton.count() > 0) {
      await joinButton.click();
      console.log('✅ 点击加入房间');
      await page.waitForTimeout(2000);
    }

    // 添加3个AI玩家
    console.log('🤖 添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      const addBotButton = await page.locator('button:has-text("添加"), button:has-text("AI"), button:has-text("机器人")').first();
      if (await addBotButton.count() > 0) {
        await addBotButton.click();
        console.log(`  ✅ 添加AI玩家 ${i + 1}/3`);
        await page.waitForTimeout(1000);
      }
    }

    // 开始游戏
    console.log('🚀 开始游戏...');
    const startButton = await page.locator('button:has-text("开始"), button:has-text("Start")').first();
    if (await startButton.count() > 0) {
      await startButton.click();
      console.log('✅ 游戏开始');
      await page.waitForTimeout(3000);
    }

    // 监控游戏流程
    console.log('\n📊 监控游戏流程...');
    let roundCount = 0;
    let skipCount = 0;
    const maxRounds = 20;

    while (roundCount < maxRounds) {
      roundCount++;
      console.log(`\n🔄 第 ${roundCount} 轮`);

      // 检查是否轮到玩家
      const isMyTurn = await page.locator('text=/轮到你|你的回合/').count() > 0;

      if (isMyTurn) {
        console.log('  👤 轮到玩家，跳过回合以触发新一轮...');

        // 点击跳过按钮
        const skipButton = await page.locator('button:has-text("跳过"), button:has-text("Pass")').first();
        if (await skipButton.count() > 0) {
          await skipButton.click();
          skipCount++;
          console.log(`  ⏭️ 玩家跳过 (${skipCount}次)`);
        }
      } else {
        console.log('  🤖 等待AI玩家行动...');
      }

      // 检查新一轮提示
      const newRoundMessage = await page.locator('text=/新一轮|新回合|所有玩家无法计算/').count() > 0;
      if (newRoundMessage) {
        console.log('\n🎉 检测到新一轮开始！');

        // 统计桌面工具牌
        const tableTools = await page.locator('[data-testid="table-tool-card"], .tool-card').count();
        console.log(`  📦 桌面工具牌数量: ${tableTools}`);

        // 检查每个玩家是否有新手牌
        const playerCards = await page.locator('[data-testid="player-hand-card"], .player-card').count();
        console.log(`  🃏 玩家手牌数量: ${playerCards}`);

        console.log('\n✅ 新一轮发牌测试成功！');
        break;
      }

      // 检查游戏是否结束
      const gameEnded = await page.locator('text=/游戏结束|获胜|Game Over/').count() > 0;
      if (gameEnded) {
        console.log('\n🏁 游戏结束');
        break;
      }

      await page.waitForTimeout(2000);
    }

    // 保存截图
    await page.screenshot({ path: 'test-new-round-final.png' });
    console.log('📸 保存最终截图: test-new-round-final.png');

    console.log('\n🔍 测试完成，浏览器保持打开10秒供检查...');
    await page.waitForTimeout(10000);

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    await page.screenshot({ path: 'test-new-round-error.png' });
  } finally {
    await browser.close();
  }
}

testNewRound();