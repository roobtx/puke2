const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,  // 显示浏览器
    slowMo: 1000      // 每步操作延迟1秒，便于观察
  });

  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });

  const page = await context.newPage();

  try {
    console.log('🎮 启动手动测试模式...');
    console.log('📱 打开游戏页面: http://localhost:3000');

    // 导航到游戏页面
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);

    // 截图当前页面
    await page.screenshot({ path: 'test-homepage.png' });
    console.log('📸 已保存首页截图: test-homepage.png');

    // 查找页面上的元素
    console.log('\n🔍 页面元素检查:');

    // 检查是否有开始游戏按钮
    const startButton = await page.locator('button:has-text("开始游戏")').count();
    if (startButton > 0) {
      console.log('  ✅ 找到"开始游戏"按钮');
    } else {
      console.log('  ❌ 未找到"开始游戏"按钮');
    }

    // 检查是否有加入房间相关元素
    const joinRoom = await page.locator('text=/加入房间|房间号|大厅/').count();
    if (joinRoom > 0) {
      console.log('  ✅ 找到房间相关元素');
    }

    // 查找所有按钮
    const buttons = await page.locator('button').all();
    console.log(`  📊 页面上共有 ${buttons.length} 个按钮`);

    // 列出所有按钮文本
    for (let i = 0; i < Math.min(buttons.length, 5); i++) {
      const text = await buttons[i].textContent();
      console.log(`    按钮${i + 1}: "${text}"`);
    }

    // 查找所有输入框
    const inputs = await page.locator('input').all();
    console.log(`  📊 页面上共有 ${inputs.length} 个输入框`);

    // 尝试点击大厅房间
    const lobbyButton = await page.locator('button:has-text("大厅")').first();
    if (await lobbyButton.count() > 0) {
      console.log('\n🏠 找到大厅按钮，点击进入...');
      await lobbyButton.click();
      await page.waitForTimeout(2000);

      // 截图大厅页面
      await page.screenshot({ path: 'test-lobby.png' });
      console.log('📸 已保存大厅截图: test-lobby.png');
    }

    // 查找房间号输入框
    const roomInput = await page.locator('input[placeholder*="房间"]').first();
    if (await roomInput.count() > 0) {
      console.log('🔑 找到房间号输入框，输入测试房间号...');
      await roomInput.fill('T001');
      await page.waitForTimeout(1000);
    }

    // 查找加入按钮
    const joinButton = await page.locator('button:has-text("加入")').first();
    if (await joinButton.count() > 0) {
      console.log('🎮 找到加入按钮，点击加入房间...');
      await joinButton.click();
      await page.waitForTimeout(3000);

      // 截图游戏页面
      await page.screenshot({ path: 'test-game.png' });
      console.log('📸 已保存游戏页面截图: test-game.png');
    }

    // 等待游戏加载
    console.log('\n⏳ 等待游戏加载...');
    await page.waitForTimeout(5000);

    // 检查游戏元素
    console.log('\n🃏 检查游戏元素:');

    // 检查工具牌
    const toolCards = await page.locator('[data-testid*="tool-card"], .tool-card, [class*="tool"]').count();
    console.log(`  工具牌数量: ${toolCards}`);

    // 检查目标牌
    const targetCards = await page.locator('[data-testid*="target-card"], .target-card, [class*="target"]').count();
    console.log(`  目标牌数量: ${targetCards}`);

    // 检查计算器
    const calculator = await page.locator('.bg-black\\/80.text-white, [class*="calculator"]').count();
    console.log(`  计算器显示: ${calculator > 0 ? '存在' : '不存在'}`);

    // 检查运算符按钮
    const operators = await page.locator('button:has-text("+"), button:has-text("-"), button:has-text("×"), button:has-text("÷")').count();
    console.log(`  运算符按钮: ${operators}`);

    // 检查括号按钮
    const brackets = await page.locator('button:has-text("("), button:has-text(")")').count();
    console.log(`  括号按钮: ${brackets}`);

    // 最终截图
    await page.screenshot({ path: 'test-final-state.png', fullPage: true });
    console.log('\n📸 已保存最终状态截图: test-final-state.png');

    console.log('\n✅ 测试完成！');
    console.log('📌 请查看生成的截图文件了解页面实际状态');
    console.log('🔍 浏览器将保持打开30秒供手动检查...');

    // 保持浏览器打开30秒
    await page.waitForTimeout(30000);

  } catch (error) {
    console.error('❌ 测试过程中出错:', error.message);

    // 错误时也截图
    await page.screenshot({ path: 'test-error.png', fullPage: true });
    console.log('📸 已保存错误状态截图: test-error.png');
  } finally {
    await browser.close();
  }
})();