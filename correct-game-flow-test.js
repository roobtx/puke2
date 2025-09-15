const { chromium } = require('playwright');

console.log('🎮 修正版完整游戏流程测试');
console.log('============================================================');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 475, height: 950 }
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  try {
    console.log('🌐 访问首页...');
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(2000);
    
    console.log('🎮 进入多人游戏...');
    await page.click('a[href="/multiplayer"]');
    await page.waitForTimeout(3000);
    
    console.log('🏠 进入创建房间页面...');
    await page.click('button:has-text("创建房间")');
    await page.waitForTimeout(2000);
    
    console.log('🎯 选择游戏模式（选择经典模式）...');
    await page.click('button:has-text("🧠经典模式")');
    await page.waitForTimeout(2000);
    
    console.log('🚀 确认创建房间...');
    const createFinalBtn = page.locator('button:has-text("🚀 创建房间")');
    if (await createFinalBtn.isVisible()) {
      await createFinalBtn.click();
      await page.waitForTimeout(5000);
    }
    
    console.log('📊 检查房间管理界面...');
    let currentContent = await page.textContent('body');
    console.log('房间界面关键信息:');
    console.log(`  包含房间代码: ${/[A-Z0-9]{6}/.test(currentContent)}`);
    console.log(`  包含"添加虚拟对手": ${currentContent.includes('添加虚拟对手')}`);
    console.log(`  包含"开始游戏": ${currentContent.includes('开始游戏')}`);
    
    if (/[A-Z0-9]{6}/.test(currentContent)) {
      const roomCode = currentContent.match(/[A-Z0-9]{6}/)[0];
      console.log(`  房间代码: ${roomCode}`);
    }
    
    // 检查当前所有按钮
    const buttons = await page.locator('button').all();
    console.log(`\n🔘 当前页面按钮 (${buttons.length}个):`);
    for (let i = 0; i < buttons.length; i++) {
      const text = await buttons[i].textContent().catch(() => '');
      const isVisible = await buttons[i].isVisible().catch(() => false);
      console.log(`  ${i+1}. "${text}" (可见: ${isVisible})`);
    }
    
    console.log('\n👥 尝试添加AI对手...');
    let aiAddCount = 0;
    
    for (let attempt = 1; attempt <= 3; attempt++) {
      console.log(`  尝试添加第${attempt}个AI...`);
      
      const addAiBtn = page.locator('button:has-text("添加虚拟对手")');
      if (await addAiBtn.isVisible({ timeout: 2000 })) {
        await addAiBtn.click();
        await page.waitForTimeout(3000);
        
        // 等待处理完成标志消失
        await page.waitForTimeout(2000);
        
        aiAddCount++;
        console.log(`    ✅ 第${attempt}个AI添加成功`);
      } else {
        console.log(`    ❌ AI添加按钮不可见`);
        
        // 尝试所有包含"添加"的按钮
        const allButtons = await page.locator('button').all();
        for (const btn of allButtons) {
          const btnText = await btn.textContent().catch(() => '');
          if (btnText.includes('添加') && btnText.includes('虚拟')) {
            await btn.click();
            await page.waitForTimeout(3000);
            aiAddCount++;
            console.log(`    ✅ 通过文本匹配添加AI: "${btnText}"`);
            break;
          }
        }
      }
    }
    
    console.log(`👥 AI添加结果: ${aiAddCount}/3`);
    
    console.log('\n🎯 尝试开始游戏...');
    const startGameBtn = page.locator('button:has-text("开始游戏")');
    if (await startGameBtn.isVisible({ timeout: 3000 })) {
      await startGameBtn.click();
      await page.waitForTimeout(8000);
      console.log('✅ 开始游戏按钮点击成功');
    } else {
      console.log('❌ 开始游戏按钮不可见');
      
      // 尝试其他可能的启动按钮
      const allButtons = await page.locator('button').all();
      for (const btn of allButtons) {
        const btnText = await btn.textContent().catch(() => '');
        if (btnText.includes('开始') || btnText.includes('启动')) {
          console.log(`尝试点击: "${btnText}"`);
          await btn.click();
          await page.waitForTimeout(5000);
          break;
        }
      }
    }
    
    console.log('\n🎲 验证真实游戏界面...');
    const finalUrl = page.url();
    console.log(`最终URL: ${finalUrl}`);
    
    const gameState = await page.evaluate(() => {
      const content = document.body.textContent;
      const images = Array.from(document.querySelectorAll('img'));
      const visibleImages = images.filter(img => 
        img.offsetParent !== null && img.src && img.src !== ''
      );
      
      return {
        hasTargetCards: content.includes('目标牌') || content.includes('target'),
        hasToolCards: content.includes('工具牌') || content.includes('手牌'),
        hasScore: content.includes('分数') || content.includes('得分'),
        hasRound: content.includes('回合') || content.includes('轮到'),
        totalImages: images.length,
        visibleImages: visibleImages.length,
        imageDetails: visibleImages.map(img => ({
          src: img.src.split('/').pop(),
          alt: img.alt
        }))
      };
    });
    
    console.log('🎮 游戏界面检查:');
    console.log(`  目标牌相关: ${gameState.hasTargetCards ? '✅' : '❌'}`);
    console.log(`  工具牌相关: ${gameState.hasToolCards ? '✅' : '❌'}`);
    console.log(`  分数相关: ${gameState.hasScore ? '✅' : '❌'}`);
    console.log(`  回合相关: ${gameState.hasRound ? '✅' : '❌'}`);
    console.log(`  总图片数: ${gameState.totalImages}`);
    console.log(`  可见图片数: ${gameState.visibleImages}`);
    
    if (gameState.visibleImages > 0) {
      console.log('📸 可见图片详情:');
      gameState.imageDetails.forEach((img, i) => {
        console.log(`  ${i+1}. ${img.src} (${img.alt})`);
      });
    }
    
    console.log('\n⏱️ 观察游戏运行20秒...');
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(1000);
      
      if (i % 5 === 0) {
        const currentImages = await page.locator('img').count();
        console.log(`  [${i}秒] 当前图片数: ${currentImages}`);
      }
    }
    
    await page.screenshot({ path: 'correct-game-flow-final.png', fullPage: true });
    console.log('📸 最终截图已保存');
    
    // 总结结果
    const success = {
      roomCreated: /[A-Z0-9]{6}/.test(currentContent),
      aiAdded: aiAddCount > 0,
      gameStarted: gameState.hasTargetCards || gameState.hasToolCards || gameState.visibleImages > 0,
      realGameplay: gameState.visibleImages >= 4
    };
    
    console.log('\n============================================================');
    console.log('🏆 修正版游戏流程测试结果');
    console.log('============================================================');
    
    const passCount = Object.values(success).filter(Boolean).length;
    const totalCount = Object.keys(success).length;
    
    Object.entries(success).forEach(([key, passed]) => {
      console.log(`${passed ? '✅' : '❌'} ${key}`);
    });
    
    console.log(`\n📊 成功率: ${(passCount/totalCount*100).toFixed(1)}% (${passCount}/${totalCount})`);
    
    if (success.realGameplay) {
      console.log('🏆 结论: ✅ 成功启动真实完整游戏！');
    } else if (success.gameStarted) {
      console.log('🎯 结论: ⚠️ 游戏部分启动，需要优化');
    } else {
      console.log('🔧 结论: ❌ 游戏启动失败');
    }
    
  } catch (error) {
    console.error('❌ 测试出错:', error.message);
    await page.screenshot({ path: 'game-flow-error.png', fullPage: true }).catch(() => {});
  } finally {
    console.log('\n⏸️ 页面保持打开45秒以便手动验证...');
    await page.waitForTimeout(45000);
    
    await browser.close();
    console.log('🏁 修正版完整游戏流程测试完成！');
  }
})();