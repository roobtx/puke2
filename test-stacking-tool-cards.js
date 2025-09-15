const { chromium } = require('playwright');

async function testStackingToolCards() {
  console.log('🧪 测试堆叠工具牌点击功能\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000
  });
  
  const page = await browser.newPage();
  page.setViewportSize({ width: 475, height: 950 });
  
  // 监听控制台
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('堆叠') || text.includes('点击') || text.includes('toolsOnTable')) {
      console.log('  🐛', text);
    }
  });
  
  try {
    console.log('📍 进入游戏...');
    await page.goto('http://localhost:3000/multiplayer');
    await page.waitForTimeout(2000);
    
    // 快速创建房间
    const usernameInput = page.locator('input').first();
    if (await usernameInput.isVisible()) {
      await usernameInput.fill('测试玩家');
      await page.locator('button:has-text("开始")').first().click();
      await page.waitForTimeout(2000);
    }
    
    await page.locator('text=大厅').first().click();
    await page.waitForTimeout(1000);
    
    await page.locator('button:has-text("创建房间")').first().click();
    await page.waitForTimeout(2000);
    
    // 添加3个AI
    console.log('🤖 添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      await page.locator('text=🤖 添加AI玩家').first().click();
      await page.waitForTimeout(2000);
    }
    
    // 开始游戏
    await page.locator('button:has-text("🚀 开始游戏")').first().click();
    await page.waitForTimeout(4000);
    
    console.log('⏳ 等待产生堆叠状态（需要5张或以上工具牌）...');
    
    // 监控游戏进行，等待堆叠状态
    let stackingFound = false;
    let attempts = 0;
    
    while (!stackingFound && attempts < 30) {
      attempts++;
      await page.waitForTimeout(5000);
      
      // 检查桌面工具牌数量
      const tableToolCards = await page.$$('[data-testid="table-tool-card"]');
      console.log(`  📊 第${attempts}次检查: 桌面有 ${tableToolCards.length} 张工具牌`);
      
      if (tableToolCards.length >= 5) {
        console.log('  ✅ 检测到堆叠状态！');
        stackingFound = true;
        
        // 测试点击
        console.log('\n🖱️ 测试堆叠工具牌点击...');
        
        // 检查是否轮到我
        const isMyTurn = await page.$eval('body', () => {
          const turnText = document.body.textContent;
          return turnText.includes('你的回合') || turnText.includes('Your turn');
        }).catch(() => false);
        
        if (isMyTurn) {
          console.log('  🎮 轮到我的回合，尝试点击堆叠工具牌...');
          
          // 点击第一张堆叠工具牌
          console.log('  点击第1张堆叠工具牌...');
          await tableToolCards[0].click();
          await page.waitForTimeout(1500);
          
          // 检查是否有选中效果
          const selectedCards = await page.$$('.ring-blue-400, .ring-3');
          console.log(`  选中状态: ${selectedCards.length > 0 ? '✅ 成功选中' : '❌ 未选中'}`);
          
          if (selectedCards.length === 0) {
            console.log('  ❌ 堆叠工具牌点击无效！BUG仍然存在');
          } else {
            console.log('  ✅ 堆叠工具牌点击正常！');
          }
        } else {
          console.log('  ⏭️ 不是我的回合，继续观察...');
        }
        
        break;
      }
      
      // 如果是我的回合但没有堆叠，跳过
      const isMyTurn = await page.$eval('body', () => {
        const turnText = document.body.textContent;
        return turnText.includes('你的回合');
      }).catch(() => false);
      
      if (isMyTurn) {
        console.log('  ⏭️ 我的回合，点击跳过继续游戏...');
        const skipBtn = await page.$('button:has-text("跳过")');
        if (skipBtn) {
          await skipBtn.click();
        }
      }
    }
    
    if (!stackingFound) {
      console.log('\n⚠️ 未能产生堆叠状态（需要5张或以上工具牌）');
    }
    
    // 截图
    await page.screenshot({ path: 'stacking-test-result.png', fullPage: true });
    console.log('\n📸 截图已保存: stacking-test-result.png');
    
    console.log('\n⏸️ 保持浏览器打开30秒供手动验证...');
    await page.waitForTimeout(30000);
    
  } catch (error) {
    console.error('❌ 测试错误:', error.message);
    await page.screenshot({ path: 'stacking-test-error.png' });
  } finally {
    await browser.close();
    console.log('\n👋 测试结束');
  }
}

testStackingToolCards().catch(console.error);