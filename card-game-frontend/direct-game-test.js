/**
 * 直接游戏测试 - 跳过主页直接进入游戏
 */

const { chromium } = require('playwright');

async function runDirectGameTest() {
  console.log('🎯 直接游戏测试启动');
  
  let browser;
  let testSuccess = false;
  
  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 800,
      devtools: false
    });
    
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 }
    });
    
    const page = await context.newPage();
    
    // WebSocket监听
    let gameStateUpdates = 0;
    let targetCardsCount = -1;
    
    page.on('websocket', ws => {
      if (ws.url().includes('3003')) {
        console.log('✅ WebSocket连接成功 (端口3003)');
        
        ws.on('framereceived', frame => {
          try {
            const data = JSON.parse(frame.payload);
            if (data.type === 'game_state_update' && data.gameState) {
              gameStateUpdates++;
              const newCount = data.gameState.targetsOnTable?.length || 0;
              console.log(`📦 状态更新 #${gameStateUpdates} - 目标牌: ${newCount}张`);
              
              if (targetCardsCount > 0 && newCount < targetCardsCount) {
                console.log('🎉 成功！目标牌数量减少，修复验证通过！');
                testSuccess = true;
              }
              targetCardsCount = newCount;
            }
          } catch (e) {
            // 忽略
          }
        });
      }
    });
    
    // 直接访问多人游戏页面
    console.log('📱 直接访问多人游戏页面...');
    await page.goto('http://localhost:3000/multiplayer');
    await page.waitForTimeout(3000);
    
    // 尝试创建或加入房间
    console.log('🏠 尝试创建房间...');
    try {
      const createBtn = await page.waitForSelector('text=创建房间', { timeout: 5000 });
      if (createBtn) {
        await createBtn.click();
        console.log('✅ 成功点击创建房间');
        await page.waitForTimeout(3000);
      }
    } catch (e) {
      console.log('⚠️ 未找到创建房间按钮');
      // 截图调试
      await page.screenshot({ path: 'multiplayer-page.png' });
    }
    
    // 等待游戏界面
    console.log('⏳ 等待游戏界面...');
    let gameLoaded = false;
    
    for (let i = 0; i < 15; i++) {
      try {
        const targetCards = await page.locator('[data-testid="target-card"]').count();
        const operators = await page.locator('text=×').count();
        
        console.log(`🔍 检查 ${i+1}/15: 目标牌=${targetCards}, 运算符=${operators}`);
        
        if (targetCards > 0 && operators > 0) {
          console.log('✅ 游戏界面加载完成！');
          gameLoaded = true;
          await page.screenshot({ path: 'game-ready.png' });
          break;
        }
        
        await page.waitForTimeout(2000);
      } catch (e) {
        console.log(`⚠️ 检查失败: ${e.message}`);
      }
    }
    
    if (gameLoaded) {
      console.log('\n🎯 开始5×5=25测试...');
      
      try {
        // 查找所有数字5
        const fives = await page.locator('[class*="Card"]').filter({ hasText: '5' });
        const fiveCount = await fives.count();
        console.log(`📊 找到${fiveCount}个数字5`);
        
        if (fiveCount >= 2) {
          // 点击第一个5
          console.log('1️⃣ 点击第一个5...');
          await fives.nth(0).click();
          await page.waitForTimeout(1000);
          
          // 点击×
          console.log('2️⃣ 点击×...');
          const multiply = await page.locator('text=×').first();
          await multiply.click();
          await page.waitForTimeout(1000);
          
          // 点击第二个5
          console.log('3️⃣ 点击第二个5...');
          await fives.nth(1).click();
          await page.waitForTimeout(1000);
          
          // 点击目标牌25
          console.log('4️⃣ 点击目标牌25...');
          const target25 = await page.locator('[data-testid="target-card"]').filter({ hasText: '25' }).first();
          if (await target25.count() > 0) {
            await target25.click();
            console.log('✅ 成功点击目标牌25');
            
            // 等待结果
            console.log('⏳ 等待处理结果...');
            await page.waitForTimeout(5000);
            
            // 检查目标牌25是否消失
            const target25After = await page.locator('[data-testid="target-card"]').filter({ hasText: '25' }).count();
            if (target25After === 0) {
              console.log('🎉 成功！目标牌25已消失！');
              testSuccess = true;
            } else {
              console.log('⚠️ 目标牌25仍存在');
            }
          } else {
            console.log('❌ 未找到目标牌25');
          }
        } else {
          console.log('❌ 数字5不足，无法完成测试');
        }
      } catch (error) {
        console.log('❌ 点击测试失败:', error.message);
      }
    } else {
      console.log('❌ 游戏界面未加载');
    }
    
    // 总结
    console.log('\n📊 测试结果');
    console.log('=================');
    console.log(`🎯 测试成功: ${testSuccess ? '✅ 是' : '❌ 否'}`);
    console.log(`📦 状态更新次数: ${gameStateUpdates}`);
    
    if (testSuccess) {
      console.log('\n🎉 恭喜！修复验证成功！');
    } else {
      console.log('\n⚠️ 需要进一步调试');
    }
    
    console.log('\n🔍 浏览器保持开启，按Ctrl+C退出');
    await new Promise(() => {});
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  }
}

process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

runDirectGameTest().catch(console.error);