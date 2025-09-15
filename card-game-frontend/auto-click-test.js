/**
 * 自动化点击测试 - 验证目标牌移除功能
 */

const { chromium } = require('playwright');

async function runAutoClickTest() {
  console.log('🚀 自动化点击测试启动');
  console.log('📋 测试目标：自动点击3×8=24，验证目标牌移除\n');
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000
  });
  
  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 }
    });
    
    const page = await context.newPage();
    
    let targetCardsCount = 0;
    let testSuccess = false;
    
    // WebSocket监听
    page.on('websocket', ws => {
      if (ws.url().includes('3003')) {
        console.log('🔌 监听游戏WebSocket (端口3003)');
        
        ws.on('framereceived', frame => {
          try {
            const data = JSON.parse(frame.payload);
            if (data.type === 'game_state_update' && data.gameState) {
              const targetsCount = data.gameState.targetsOnTable?.length || 0;
              console.log(`📦 游戏状态更新 - 桌面目标牌数量: ${targetsCount}`);
              
              if (targetCardsCount > 0 && targetsCount < targetCardsCount) {
                console.log('✅ 成功！检测到目标牌数量减少！修复已验证！');
                testSuccess = true;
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
    console.log('📱 访问游戏界面...');
    await page.goto('http://localhost:3004');
    await page.waitForTimeout(3000);
    
    // 2. 进入多人游戏
    console.log('🎮 点击"4人对战模式"...');
    try {
      const multiplayerBtn = await page.waitForSelector('text=4人对战模式', { timeout: 10000 });
      await multiplayerBtn.click();
      await page.waitForTimeout(2000);
    } catch (e) {
      console.log('⚠️ 未找到4人对战模式按钮，尝试其他方式...');
    }
    
    // 3. 创建房间或开始游戏
    console.log('🏠 创建游戏房间...');
    try {
      const createBtn = await page.waitForSelector('text=创建房间', { timeout: 5000 });
      await createBtn.click();
      await page.waitForTimeout(2000);
    } catch (e) {
      console.log('⚠️ 未找到创建房间按钮，尝试开始游戏...');
      try {
        const startBtn = await page.waitForSelector('text=开始游戏', { timeout: 3000 });
        await startBtn.click();
        await page.waitForTimeout(2000);
      } catch (e2) {
        console.log('⚠️ 继续等待游戏界面...');
      }
    }
    
    // 4. 等待游戏开始
    console.log('⏳ 等待游戏界面加载...');
    let gameStarted = false;
    for (let attempts = 0; attempts < 30; attempts++) {
      const toolCards = await page.$$('[class*="ToolCard"]');
      const targetCards = await page.$$('[class*="TargetCard"]');
      
      if (toolCards.length > 0 && targetCards.length > 0) {
        console.log(`✅ 游戏界面已加载！工具牌: ${toolCards.length}, 目标牌: ${targetCards.length}`);
        gameStarted = true;
        break;
      }
      
      await page.waitForTimeout(2000);
      console.log(`⏳ 等待中... 尝试 ${attempts + 1}/30`);
    }
    
    if (!gameStarted) {
      console.log('❌ 游戏界面加载超时');
      return;
    }
    
    // 5. 自动执行点击序列：3 × 8 = 24
    console.log('\n🎯 开始自动点击序列：');
    
    // 等待一段时间确保WebSocket连接稳定
    await page.waitForTimeout(3000);
    
    try {
      console.log('1️⃣ 寻找并点击数字3的工具牌...');
      // 先尝试点击包含"3"文本的工具牌
      const toolCard3 = await page.locator('[class*="ToolCard"]:has-text("3")').first();
      if (await toolCard3.isVisible()) {
        await toolCard3.click();
        console.log('✅ 已点击工具牌 3');
        await page.waitForTimeout(1000);
      } else {
        console.log('⚠️ 未找到工具牌 3');
      }
      
      console.log('2️⃣ 点击运算符×...');
      const multiplyBtn = await page.locator('text=×').first();
      if (await multiplyBtn.isVisible()) {
        await multiplyBtn.click();
        console.log('✅ 已点击运算符 ×');
        await page.waitForTimeout(1000);
      } else {
        console.log('⚠️ 未找到运算符 ×');
      }
      
      console.log('3️⃣ 寻找并点击数字8的工具牌...');
      const toolCard8 = await page.locator('[class*="ToolCard"]:has-text("8")').first();
      if (await toolCard8.isVisible()) {
        await toolCard8.click();
        console.log('✅ 已点击工具牌 8');
        await page.waitForTimeout(1000);
      } else {
        console.log('⚠️ 未找到工具牌 8');
      }
      
      console.log('4️⃣ 寻找并点击目标牌24...');
      const targetCard24 = await page.locator('[class*="TargetCard"]:has-text("24")').first();
      if (await targetCard24.isVisible()) {
        await targetCard24.click();
        console.log('✅ 已点击目标牌 24');
        await page.waitForTimeout(2000);
      } else {
        console.log('⚠️ 未找到目标牌 24');
      }
      
    } catch (error) {
      console.log('❌ 点击操作失败:', error.message);
    }
    
    // 6. 等待结果
    console.log('\n⏳ 等待测试结果...');
    await page.waitForTimeout(5000);
    
    if (testSuccess) {
      console.log('\n🎉 测试成功！目标牌移除功能已修复！');
    } else {
      console.log('\n⚠️ 未检测到目标牌移除，可能需要进一步调试');
    }
    
    console.log('\n📝 测试完成。浏览器将保持打开以供手动检查...');
    console.log('按 Ctrl+C 退出测试');
    
    // 保持运行以供手动检查
    await new Promise(() => {});
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  } finally {
    // 不自动关闭浏览器，让用户手动查看
  }
}

// 优雅退出
process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

runAutoClickTest().catch(console.error);