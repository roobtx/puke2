/**
 * 手动Playwright测试 - 跨玩家工具牌功能验证
 * 允许用户手动操作，验证修复效果
 */

const { chromium } = require('playwright');

async function runManualPlaywrightTest() {
  console.log('🎭 启动手动Playwright测试');
  console.log('🎯 目标：手动验证跨玩家工具牌功能');
  console.log('📋 用户可以手动操作浏览器验证修复效果\n');
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 1000,
    devtools: true,
    args: [
      '--start-maximized',
      '--disable-web-security',
      '--disable-features=VizDisplayCompositor'
    ]
  });
  
  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 },
      recordVideo: { dir: 'test-videos/' }
    });
    
    const page = await context.newPage();
    
    // 控制台日志监听
    page.on('console', msg => {
      console.log(`🖥️ 浏览器控制台: ${msg.text()}`);
    });
    
    // WebSocket连接监听
    let gameStateUpdates = 0;
    page.on('websocket', ws => {
      console.log('🔌 WebSocket连接:', ws.url());
      
      ws.on('framereceived', frame => {
        try {
          const data = JSON.parse(frame.payload);
          if (data.gameState) {
            gameStateUpdates++;
            console.log(`📦 游戏状态更新 #${gameStateUpdates}:`, {
              当前玩家: data.gameState.currentPlayerId,
              游戏状态: data.gameState.gameStatus,
              玩家数量: data.gameState.players?.length || 0
            });
            
            // 显示玩家工具牌情况
            if (data.gameState.players) {
              data.gameState.players.forEach((player, index) => {
                console.log(`  玩家${index + 1}(${player.userId}): ${player.handCards?.length || 0}张手牌`);
              });
            }
          }
        } catch (e) {
          // 忽略非JSON消息
        }
      });
    });
    
    console.log('📱 正在访问游戏首页...');
    await page.goto('http://localhost:3000');
    
    console.log('⏳ 页面加载完成，请手动操作浏览器进行测试');
    console.log('\n📋 手动测试指南:');
    console.log('1. 🎮 点击进入游戏模式（单人或多人）');
    console.log('2. ⏳ 等待游戏开始，出现工具牌和目标牌');
    console.log('3. 🎯 验证关键功能：');
    console.log('   - 计算器显示是否正常');
    console.log('   - 能否点击其他玩家的工具牌');
    console.log('   - 工具牌→运算符→工具牌→目标牌的流程');
    console.log('4. 🧮 测试具体场景：');
    console.log('   - 尝试4×6=24或其他计算');
    console.log('   - 验证跨玩家工具牌选择');
    console.log('5. ✅ 确认guize9.md规则实现正确');
    
    console.log('\n💡 修复验证要点:');
    console.log('- 所有工具牌应该都可以点击（无isDisabled限制）');
    console.log('- 不应有pointer-events-none阻止点击');
    console.log('- 计算器应正确显示选择的牌和运算符');
    console.log('- 可以使用所有玩家的工具牌进行计算');
    
    console.log('\n🔍 开发者工具使用：');
    console.log('- F12打开开发者工具');
    console.log('- 在Elements面板检查工具牌的disabled属性');
    console.log('- 在Console面板查看游戏状态和错误');
    console.log('- 在Network面板监控WebSocket通信');
    
    // 保持浏览器打开，让用户手动测试
    console.log('\n🎭 浏览器已启动，请进行手动测试...');
    console.log('⚠️ 测试完成后请在终端按Ctrl+C结束测试');
    
    // 定期输出状态信息
    let statusCounter = 0;
    const statusInterval = setInterval(() => {
      statusCounter++;
      console.log(`\n📊 测试状态 #${statusCounter}:`);
      console.log(`- 浏览器运行时间: ${statusCounter * 30}秒`);
      console.log(`- WebSocket状态更新: ${gameStateUpdates}次`);
      console.log(`- 当前页面: ${page.url()}`);
      
      // 每2分钟提醒一次测试要点
      if (statusCounter % 4 === 0) {
        console.log('\n🎯 测试提醒: 请验证跨玩家工具牌功能是否正常');
      }
    }, 30000);
    
    // 添加页面导航监听
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) {
        console.log(`🧭 页面导航到: ${frame.url()}`);
      }
    });
    
    // 监听网络错误
    page.on('requestfailed', request => {
      console.log(`❌ 网络请求失败: ${request.url()}`);
    });
    
    // 监听页面错误
    page.on('pageerror', error => {
      console.log(`❌ 页面错误: ${error.message}`);
    });
    
    // 等待用户手动测试（无限等待）
    await new Promise(() => {
      // 永不resolve，保持浏览器打开
    });
    
  } catch (error) {
    console.error('❌ 测试启动失败:', error);
  } finally {
    // 这段代码实际不会执行，因为上面是无限等待
    // 只有用户按Ctrl+C才会结束程序
    console.log('🔚 测试结束，关闭浏览器...');
    await browser.close();
  }
}

// 优雅的程序退出处理
process.on('SIGINT', () => {
  console.log('\n👋 收到退出信号，正在关闭浏览器...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 收到终止信号，正在关闭浏览器...');
  process.exit(0);
});

// 启动手动测试
runManualPlaywrightTest().catch(error => {
  console.error('手动测试启动失败:', error);
  process.exit(1);
});