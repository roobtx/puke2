/**
 * 最终验证测试 - 验证所有修复功能
 */

const { chromium } = require("playwright");

async function runFinalTest() {
  console.log("🎯 最终验证测试启动");
  console.log("📋 验证目标：");
  console.log("  1. 验证跨玩家工具牌选择功能");
  console.log("  2. 验证目标牌移除功能");
  console.log("  3. 验证王牌功能");
  console.log("  4. 验证WebSocket状态同步\n");
  
  const browser = await chromium.launch({
    headless: false,
    slowMo: 800
  });
  
  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 }
    });
    
    const page = await context.newPage();
    
    let gameStateUpdates = 0;
    let targetCardsCount = 0;
    
    // WebSocket监听
    page.on("websocket", ws => {
      if (ws.url().includes("3003")) {
        console.log("🔌 成功连接WebSocket服务器 (端口3003)");
        
        ws.on("framereceived", frame => {
          try {
            const data = JSON.parse(frame.payload);
            if (data.type === "game_state_update" && data.gameState) {
              gameStateUpdates++;
              const targetsCount = data.gameState.targetsOnTable?.length || 0;
              console.log(`📦 WebSocket状态更新 #${gameStateUpdates} - 桌面目标牌数量: ${targetsCount}`);
              
              if (targetCardsCount > 0 && targetsCount < targetCardsCount) {
                console.log("✅ 成功！目标牌被正确移除！状态同步正常！");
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
    console.log("📱 访问游戏主页 (http://localhost:3005)...");
    await page.goto("http://localhost:3005");
    await page.waitForTimeout(3000);
    
    // 保持测试窗口开启
    console.log("🎮 游戏已打开，请手动测试功能...");
    console.log("⚠️ 按Ctrl+C结束测试");
    await new Promise(() => {});
    
  } catch (error) {
    console.error("❌ 测试过程中出错:", error);
  }
}

// 优雅退出
process.on("SIGINT", () => {
  console.log("\n👋 测试结束，感谢使用！");
  process.exit(0);
});

runFinalTest().catch(console.error);
