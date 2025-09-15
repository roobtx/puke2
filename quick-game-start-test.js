const { chromium } = require('playwright');

console.log('⚡ 快速游戏启动测试');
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
    
    console.log('🏠 创建房间...');
    await page.click('button:has-text("创建房间")');
    await page.waitForTimeout(3000);
    
    // 立即检查页面上的所有按钮
    const buttons = await page.locator('button').all();
    console.log(`\n🔍 页面当前按钮数量: ${buttons.length}`);
    
    for (let i = 0; i < buttons.length; i++) {
      const text = await buttons[i].textContent().catch(() => '');
      const isVisible = await buttons[i].isVisible().catch(() => false);
      console.log(`  按钮${i+1}: "${text}" (可见: ${isVisible})`);
    }
    
    // 检查页面内容
    const pageContent = await page.textContent('body');
    console.log('\n📄 页面关键信息:');
    console.log(`  包含"添加虚拟对手": ${pageContent.includes('添加虚拟对手')}`);
    console.log(`  包含"开始游戏": ${pageContent.includes('开始游戏')}`);
    console.log(`  包含房间代码: ${/[A-Z0-9]{6}/.test(pageContent)}`);
    
    if (/[A-Z0-9]{6}/.test(pageContent)) {
      const roomCode = pageContent.match(/[A-Z0-9]{6}/)[0];
      console.log(`  房间代码: ${roomCode}`);
    }
    
    // 尝试点击任何包含"添加"的按钮
    let aiAttempts = 0;
    for (const button of buttons) {
      const text = await button.textContent().catch(() => '');
      if (text.includes('添加') || text.includes('虚拟') || text.includes('AI')) {
        console.log(`\n🤖 尝试点击: "${text}"`);
        try {
          await button.click();
          await page.waitForTimeout(2000);
          aiAttempts++;
          console.log(`  ✅ 点击成功 ${aiAttempts}`);
          
          if (aiAttempts >= 3) break;
        } catch (e) {
          console.log(`  ❌ 点击失败: ${e.message}`);
        }
      }
    }
    
    // 尝试启动游戏
    console.log('\n🎯 尝试启动游戏...');
    const updatedButtons = await page.locator('button').all();
    
    for (const button of updatedButtons) {
      const text = await button.textContent().catch(() => '');
      if (text.includes('开始') && (text.includes('游戏') || text.includes('对战'))) {
        console.log(`🎮 找到开始游戏按钮: "${text}"`);
        try {
          await button.click();
          await page.waitForTimeout(5000);
          console.log('✅ 游戏启动点击成功');
          break;
        } catch (e) {
          console.log(`❌ 启动失败: ${e.message}`);
        }
      }
    }
    
    // 检查最终状态
    console.log('\n🎲 检查最终游戏状态...');
    const finalUrl = page.url();
    console.log(`当前URL: ${finalUrl}`);
    
    const finalContent = await page.textContent('body');
    const hasTargetCards = finalContent.includes('目标牌') || finalContent.includes('target');
    const hasToolCards = finalContent.includes('工具牌') || finalContent.includes('tool');
    const hasGame = finalContent.includes('游戏') && !finalContent.includes('创建');
    
    console.log(`目标牌相关: ${hasTargetCards}`);
    console.log(`工具牌相关: ${hasToolCards}`);
    console.log(`游戏状态: ${hasGame}`);
    
    // 检查图片
    const images = await page.locator('img').count();
    console.log(`页面图片数量: ${images}`);
    
    if (images > 0) {
      const imageDetails = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('img')).map(img => ({
          src: img.src,
          visible: img.offsetParent !== null
        })).filter(img => img.visible);
      });
      
      console.log('可见图片:');
      imageDetails.forEach((img, i) => {
        console.log(`  ${i+1}. ${img.src}`);
      });
    }
    
    await page.screenshot({ path: 'quick-game-test.png', fullPage: true });
    
  } catch (error) {
    console.error('测试出错:', error.message);
  } finally {
    console.log('\n⏸️ 保持页面打开30秒...');
    await page.waitForTimeout(30000);
    await browser.close();
  }
})();