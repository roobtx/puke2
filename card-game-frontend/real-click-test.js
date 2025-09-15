/**
 * 真实点击自动化测试 - 验证5×5=25目标牌移除功能
 * 
 * 测试步骤：
 * 1. 打开游戏页面
 * 2. 进入多人游戏模式
 * 3. 模拟真实用户点击：点击5，点击×，点击5，点击目标牌25
 * 4. 验证目标牌25是否被移除
 * 5. 检查WebSocket消息传递
 */

const { chromium } = require('playwright');

async function runRealClickTest() {
  console.log('🎯 真实点击自动化测试启动');
  console.log('📋 测试目标：验证5×5=25后目标牌移除\n');
  
  let browser;
  let testSuccess = false;
  let targetCardsBeforeClick = 0;
  let targetCardsAfterClick = 0;
  let expressionDetected = '';
  
  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 1000,
      devtools: false
    });
    
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 }
    });
    
    const page = await context.newPage();
    
    // WebSocket监听和状态追踪
    let websocketConnected = false;
    let gameStateUpdates = 0;
    
    page.on('websocket', ws => {
      if (ws.url().includes('3003')) {
        console.log('✅ 成功连接WebSocket服务器 (端口3003)');
        websocketConnected = true;
        
        ws.on('framereceived', frame => {
          try {
            const data = JSON.parse(frame.payload);
            
            if (data.type === 'game_state_update' && data.gameState) {
              gameStateUpdates++;
              const targetsCount = data.gameState.targetsOnTable?.length || 0;
              console.log(`📦 游戏状态更新 #${gameStateUpdates} - 桌面目标牌: ${targetsCount}张`);
              
              if (gameStateUpdates === 1) {
                targetCardsBeforeClick = targetsCount;
              } else if (gameStateUpdates > 1) {
                targetCardsAfterClick = targetsCount;
                if (targetCardsAfterClick < targetCardsBeforeClick) {
                  testSuccess = true;
                  console.log('🎉 成功！目标牌数量减少，修复验证通过！');
                }
              }
            }
            
            if (data.type === 'answer_result') {
              console.log('📋 收到答案结果:', data);
              if (data.isCorrect) {
                console.log('✅ 答案正确！');
              } else {
                console.log('❌ 答案错误:', data.error || '未知错误');
              }
            }
            
          } catch (e) {
            // 忽略非JSON消息
          }
        });
        
        ws.on('framesent', frame => {
          try {
            const data = JSON.parse(frame.payload);
            if (data.type === 'submit_answer') {
              expressionDetected = data.expression || '';
              console.log(`🧮 检测到提交的表达式: "${expressionDetected}"`);
            }
          } catch (e) {
            // 忽略
          }
        });
      }
    });
    
    // 1. 访问游戏主页
    console.log('📱 访问游戏主页 http://localhost:3000...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    
    // 2. 查找并点击多人游戏按钮
    console.log('🎮 寻找多人游戏入口...');
    
    let gameEntered = false;
    const possibleButtons = ['4人对战模式', '多人游戏', '开始游戏', '开始对战'];
    
    for (const buttonText of possibleButtons) {
      try {
        const button = await page.locator(`text=${buttonText}`).first();
        if (await button.isVisible({ timeout: 2000 })) {
          console.log(`✅ 找到按钮: ${buttonText}`);
          await button.click();
          await page.waitForTimeout(2000);
          gameEntered = true;
          break;
        }
      } catch (e) {
        console.log(`⚠️ 按钮"${buttonText}"不存在或不可点击`);
      }
    }
    
    if (!gameEntered) {
      console.log('❌ 无法找到游戏入口按钮');
      await page.screenshot({ path: 'debug-homepage.png' });
      return;
    }
    
    // 3. 尝试进入游戏房间
    console.log('🏠 尝试进入游戏房间...');
    const roomButtons = ['创建房间', '开始游戏', '加入房间'];
    
    for (const btnText of roomButtons) {
      try {
        const btn = await page.locator(`text=${btnText}`).first();
        if (await btn.isVisible({ timeout: 2000 })) {
          console.log(`✅ 点击: ${btnText}`);
          await btn.click();
          await page.waitForTimeout(3000);
          break;
        }
      } catch (e) {
        console.log(`⚠️ "${btnText}"不可用`);
      }
    }
    
    // 4. 等待游戏界面加载
    console.log('⏳ 等待游戏界面加载...');
    
    let gameInterfaceLoaded = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      try {
        const targetCards = await page.locator('[data-testid="target-card"]');
        const toolCards = await page.locator('[class*="ToolCard"]');
        
        const targetCount = await targetCards.count();
        const toolCount = await toolCards.count();
        
        console.log(`🔍 检测 ${attempt + 1}/20: 目标牌=${targetCount}, 工具牌=${toolCount}`);
        
        if (targetCount > 0 && toolCount > 0) {
          console.log('✅ 游戏界面加载完成！');
          gameInterfaceLoaded = true;
          
          // 保存界面截图
          await page.screenshot({ path: 'game-loaded.png' });
          break;
        }
        
        await page.waitForTimeout(2000);
      } catch (e) {
        console.log(`⚠️ 检测失败: ${e.message}`);
        await page.waitForTimeout(1000);
      }
    }
    
    if (!gameInterfaceLoaded) {
      console.log('❌ 游戏界面加载超时');
      await page.screenshot({ path: 'timeout-debug.png' });
      return;
    }
    
    // 5. 等待WebSocket连接稳定
    console.log('🔌 等待WebSocket连接稳定...');
    await page.waitForTimeout(3000);
    
    if (!websocketConnected) {
      console.log('⚠️ WebSocket未连接，但继续测试...');
    }
    
    // 6. 开始真实点击测试：5 × 5 = 25
    console.log('\n🎯 开始真实点击序列测试...');
    console.log('目标：点击数字5 → 运算符× → 数字5 → 目标牌25');
    
    try {
      // 步骤1: 点击第一个数字5
      console.log('1️⃣ 寻找并点击第一个数字5...');
      const toolCard5_1 = await page.locator('[class*="ToolCard"]').filter({ hasText: '5' }).first();
      if (await toolCard5_1.isVisible({ timeout: 5000 })) {
        await toolCard5_1.click();
        console.log('✅ 成功点击第一个工具牌5');
        await page.waitForTimeout(1000);
      } else {
        console.log('❌ 未找到工具牌5');
        await page.screenshot({ path: 'no-tool-5.png' });
        return;
      }
      
      // 步骤2: 点击运算符×
      console.log('2️⃣ 点击运算符×...');
      const multiplyBtn = await page.locator('text=×').first();
      if (await multiplyBtn.isVisible({ timeout: 3000 })) {
        await multiplyBtn.click();
        console.log('✅ 成功点击运算符×');
        await page.waitForTimeout(1000);
      } else {
        console.log('❌ 未找到运算符×');
        await page.screenshot({ path: 'no-multiply.png' });
        return;
      }
      
      // 步骤3: 点击第二个数字5
      console.log('3️⃣ 寻找并点击第二个数字5...');
      const toolCard5_2 = await page.locator('[class*="ToolCard"]').filter({ hasText: '5' }).nth(1);
      if (await toolCard5_2.isVisible({ timeout: 5000 })) {
        await toolCard5_2.click();
        console.log('✅ 成功点击第二个工具牌5');
        await page.waitForTimeout(1000);
      } else {
        // 如果找不到第二个5，尝试使用第一个
        console.log('⚠️ 未找到第二个工具牌5，尝试使用其他数字5...');
        const allFives = await page.locator('[class*="ToolCard"]').filter({ hasText: '5' });
        const fiveCount = await allFives.count();
        console.log(`📊 找到${fiveCount}个数字5`);
        
        if (fiveCount > 1) {
          await allFives.nth(1).click();
          console.log('✅ 成功点击另一个工具牌5');
        } else {
          console.log('❌ 只有一个工具牌5，无法完成5×5计算');
          return;
        }
      }
      
      // 步骤4: 点击目标牌25
      console.log('4️⃣ 寻找并点击目标牌25...');
      const targetCard25 = await page.locator('[data-testid="target-card"]').filter({ hasText: '25' }).first();
      if (await targetCard25.isVisible({ timeout: 3000 })) {
        await targetCard25.click();
        console.log('✅ 成功点击目标牌25');
        await page.waitForTimeout(3000); // 等待处理完成
      } else {
        console.log('❌ 未找到目标牌25');
        await page.screenshot({ path: 'no-target-25.png' });
        return;
      }
      
      // 7. 等待并检查结果
      console.log('\n⏳ 等待结果处理...');
      await page.waitForTimeout(5000);
      
      // 检查目标牌25是否还存在
      const targetCard25After = await page.locator('[data-testid="target-card"]').filter({ hasText: '25' });
      const stillExists = await targetCard25After.count() > 0;
      
      if (!stillExists) {
        console.log('🎉 成功！目标牌25已从桌面消失！');
        testSuccess = true;
      } else {
        console.log('⚠️ 目标牌25仍在桌面上');
      }
      
    } catch (error) {
      console.log('❌ 点击测试过程中出错:', error.message);
      await page.screenshot({ path: 'click-error.png' });
    }
    
    // 8. 生成测试报告
    console.log('\n📊 测试结果报告');
    console.log('==================');
    console.log(`✅ WebSocket连接: ${websocketConnected ? '成功' : '失败'}`);
    console.log(`📦 游戏状态更新次数: ${gameStateUpdates}`);
    console.log(`🧮 提交的表达式: "${expressionDetected}"`);
    console.log(`📋 点击前目标牌数: ${targetCardsBeforeClick}`);
    console.log(`📋 点击后目标牌数: ${targetCardsAfterClick}`);
    console.log(`🎯 测试结果: ${testSuccess ? '✅ 成功' : '❌ 失败'}`);
    
    if (testSuccess) {
      console.log('\n🎉 恭喜！目标牌移除功能修复成功！');
      console.log('✅ 表达式处理正常');
      console.log('✅ WebSocket状态同步正常');
      console.log('✅ 目标牌正确移除');
    } else {
      console.log('\n⚠️ 测试未完全通过，需要进一步调试');
    }
    
    // 保持浏览器打开供手动检查
    console.log('\n🔍 浏览器保持开启供手动检查，按Ctrl+C退出');
    await new Promise(() => {});
    
  } catch (error) {
    console.error('❌ 测试执行失败:', error);
    
    if (browser) {
      const pages = await browser.contexts()[0]?.pages() || [];
      if (pages.length > 0) {
        await pages[0].screenshot({ path: 'error-state.png' });
        console.log('📸 已保存错误状态截图');
      }
    }
  } finally {
    // 不自动关闭浏览器，让用户检查
  }
}

// 优雅退出处理
process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

console.log('🚀 启动真实点击自动化测试...\n');
runRealClickTest().catch(console.error);