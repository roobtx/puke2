/**
 * 快速修复测试 - 验证目标牌移除bug修复
 */

const { chromium } = require('playwright');

async function runQuickFixTest() {
  console.log('🔧 快速修复验证测试');
  console.log('📋 测试目标：验证3×8=24后，目标牌24是否被正确移除\n');
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 800
  });
  
  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 }
    });
    
    const page = await context.newPage();
    
    let targetCardsCount = 0;
    
    // WebSocket监听
    page.on('websocket', ws => {
      if (ws.url().includes('3003')) {
        console.log('🔌 监听游戏WebSocket');
        
        ws.on('framereceived', frame => {
          try {
            const data = JSON.parse(frame.payload);
            if (data.type === 'game_state_update' && data.gameState) {
              const targetsCount = data.gameState.targetsOnTable?.length || 0;
              console.log(`📦 游戏状态更新 - 桌面目标牌数量: ${targetsCount}`);
              
              if (targetCardsCount > 0 && targetsCount < targetCardsCount) {
                console.log('✅ 检测到目标牌数量减少！修复成功！');
              }
              targetCardsCount = targetsCount;
            }
          } catch (e) {
            // 忽略非JSON
          }
        });
      }
    });
    
    // 1. 访问游戏
    console.log('📱 访问游戏并进入多人模式...');
    await page.goto('http://localhost:3004');
    await page.waitForTimeout(2000);
    
    // 2. 进入多人游戏
    const multiplayerBtn = await page.waitForSelector('text=4人对战模式', { timeout: 10000 });
    await multiplayerBtn.click();
    await page.waitForTimeout(2000);
    
    // 3. 创建房间
    try {
      const createBtn = await page.waitForSelector('text=创建房间', { timeout: 5000 });
      await createBtn.click();
    } catch {
      console.log('⚠️ 直接尝试开始游戏...');
    }
    
    await page.waitForTimeout(3000);
    
    // 4. 等待游戏开始
    console.log('⏳ 等待游戏开始...');
    let attempts = 0;
    while (attempts < 20) {
      attempts++;
      const toolCards = await page.$$('[class*="ToolCard"]');
      const targetCards = await page.$$('[class*="TargetCard"]');
      
      if (toolCards.length > 0 && targetCards.length > 0) {
        console.log(`✅ 游戏开始！工具牌: ${toolCards.length}, 目标牌: ${targetCards.length}`);
        break;
      }
      
      await page.waitForTimeout(2000);
    }
    
    console.log('\n🎯 请手动执行测试：');
    console.log('1. 点击数字3的工具牌');
    console.log('2. 点击运算符×');
    console.log('3. 点击数字8的工具牌');
    console.log('4. 点击目标牌24');
    console.log('5. 观察控制台输出，检查目标牌是否被移除');
    console.log('\n💡 如果修复成功，您会看到"检测到目标牌数量减少！修复成功！"');
    console.log('⚠️ 测试完成后请按Ctrl+C结束');
    
    // 保持运行
    await new Promise(() => {});
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  } finally {
    await browser.close();
  }
}

// 优雅退出
process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

runQuickFixTest().catch(console.error);