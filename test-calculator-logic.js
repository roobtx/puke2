const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  const page = await context.newPage();

  try {
    console.log('🎮 启动计算器逻辑测试...');

    // 导航到游戏页面 (前端现在在3000端口)
    await page.goto('http://localhost:3000');
    console.log('✅ 页面加载成功');

    // 进入游戏
    await page.waitForSelector('button:has-text("开始游戏")', { timeout: 5000 });
    await page.click('button:has-text("开始游戏")');
    console.log('✅ 进入游戏房间');

    // 等待游戏开始
    await page.waitForTimeout(2000);

    // 检查是否轮到当前玩家
    const isMyTurn = await page.locator('text=/轮到你/').count() > 0;

    if (isMyTurn) {
      console.log('✅ 轮到当前玩家');

      // 测试新的工具牌点击逻辑
      console.log('\n📝 测试工具牌点击逻辑...');

      // 1. 点击第一张工具牌
      const toolCards = await page.locator('[data-testid="player-hand-card"]').all();
      if (toolCards.length > 0) {
        await toolCards[0].click();
        console.log('  - 点击了第一张工具牌');
        await page.waitForTimeout(1000);

        // 检查计算器显示
        let display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
        console.log(`  - 计算器显示: "${display}"`);

        // 2. 再点击第二张工具牌（应该替换第一张）
        if (toolCards.length > 1) {
          await toolCards[1].click();
          console.log('  - 点击了第二张工具牌（应该替换第一张）');
          await page.waitForTimeout(1000);

          display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
          console.log(`  - 计算器显示: "${display}"`);
        }

        // 3. 点击运算符（应该锁定当前工具牌）
        console.log('\n📝 测试运算符点击...');
        await page.click('button:has-text("+"):not(:has-text("开始"))');
        console.log('  - 点击了 + 运算符');
        await page.waitForTimeout(1000);

        display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
        console.log(`  - 计算器显示: "${display}"`);

        // 4. 点击另一张工具牌完成公式
        if (toolCards.length > 2) {
          await toolCards[2].click();
          console.log('  - 点击了第三张工具牌');
          await page.waitForTimeout(1000);

          display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
          console.log(`  - 完整公式: "${display}"`);
        } else if (toolCards.length > 0) {
          // 如果没有第三张，再点击第一张
          await toolCards[0].click();
          console.log('  - 再次点击第一张工具牌');
          await page.waitForTimeout(1000);

          display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
          console.log(`  - 完整公式: "${display}"`);
        }

        // 5. 测试括号
        console.log('\n📝 测试括号功能...');
        await page.click('button:has-text("×")');
        console.log('  - 清除并重新开始，点击清除按钮');

        // 点击清除按钮
        const clearButton = await page.locator('.bg-red-500').first();
        if (await clearButton.isVisible()) {
          await clearButton.click();
          console.log('  - 清除计算器');
          await page.waitForTimeout(500);
        }

        // 测试带括号的公式: (a + b) × c
        await page.click('button:has-text("(")');
        console.log('  - 点击左括号 (');
        await page.waitForTimeout(500);

        if (toolCards.length > 0) {
          await toolCards[0].click();
          console.log('  - 点击第一张工具牌');
          await page.waitForTimeout(500);

          await page.click('button:has-text("+"):not(:has-text("开始"))');
          console.log('  - 点击 + 运算符');
          await page.waitForTimeout(500);

          if (toolCards.length > 1) {
            await toolCards[1].click();
            console.log('  - 点击第二张工具牌');
            await page.waitForTimeout(500);
          }

          await page.click('button:has-text(")")');
          console.log('  - 点击右括号 )');
          await page.waitForTimeout(500);

          await page.click('button:has-text("×")');
          console.log('  - 点击 × 运算符');
          await page.waitForTimeout(500);

          if (toolCards.length > 2) {
            await toolCards[2].click();
            console.log('  - 点击第三张工具牌');
          } else if (toolCards.length > 0) {
            await toolCards[0].click();
            console.log('  - 再次点击第一张工具牌');
          }
          await page.waitForTimeout(500);

          display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
          console.log(`  - 带括号的完整公式: "${display}"`);
        }

        // 6. 点击目标牌测试自动提交
        console.log('\n📝 测试目标牌点击自动提交...');
        const targetCards = await page.locator('[data-testid="target-card"]').all();
        if (targetCards.length > 0) {
          await targetCards[0].click();
          console.log('  - 点击了目标牌，应该自动提交');
          await page.waitForTimeout(2000);

          // 检查是否提交成功（计算器应该被清空）
          display = await page.locator('.bg-black\\/80.text-white').textContent().catch(() => '');
          if (!display) {
            console.log('  ✅ 自动提交成功，计算器已清空');
          } else {
            console.log('  ⚠️ 可能提交失败或公式不完整');
          }
        }
      }

    } else {
      console.log('⏳ 不是当前玩家回合，等待...');
    }

    console.log('\n✅ 测试完成！');
    console.log('🔍 请手动检查游戏界面确认功能正常');

    // 保持浏览器打开10秒供观察
    await page.waitForTimeout(10000);

  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  } finally {
    await browser.close();
  }
})();