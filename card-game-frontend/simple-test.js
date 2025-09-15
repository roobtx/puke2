/**
 * 简单测试 - 仅打开浏览器供手动测试
 */

const { chromium } = require('playwright');

async function openBrowser() {
  console.log('🌐 打开浏览器进行手动测试...');
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 0,
    devtools: true
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  // WebSocket监听
  page.on('websocket', ws => {
    if (ws.url().includes('3003')) {
      console.log('✅ WebSocket连接成功 (端口3003)');
      
      ws.on('framereceived', frame => {
        try {
          const data = JSON.parse(frame.payload);
          if (data.type === 'game_state_update' && data.gameState) {
            const targetsCount = data.gameState.targetsOnTable?.length || 0;
            console.log(`📦 游戏状态更新 - 桌面目标牌: ${targetsCount}张`);
            console.log('目标牌:', data.gameState.targetsOnTable?.map(c => c.value) || []);
          }
          if (data.type === 'answer_result') {
            console.log('📋 答案结果:', data);
          }
        } catch (e) {
          // 忽略
        }
      });
    }
  });
  
  console.log('📱 访问游戏主页...');
  await page.goto('http://localhost:3001');
  
  console.log('\n🎮 手动测试说明:');
  console.log('1. 点击"4人对战模式"');
  console.log('2. 创建房间');
  console.log('3. 测试5×5=25计算');
  console.log('4. 检查目标牌是否正确移除');
  console.log('5. 观察控制台WebSocket消息');
  console.log('\n⚠️ 按Ctrl+C结束测试');
  
  // 保持运行
  await new Promise(() => {});
}

process.on('SIGINT', () => {
  console.log('\n👋 测试结束');
  process.exit(0);
});

openBrowser().catch(console.error);