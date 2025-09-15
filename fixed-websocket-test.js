const { chromium } = require('playwright');

console.log('🔌 修复后WebSocket连接测试');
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
  
  // 监听控制台日志
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('WEBSOCKET') || text.includes('Socket') || text.includes('连接') || text.includes('DEBUG')) {
      console.log(`[浏览器] ${msg.type()}: ${text}`);
    }
  });

  try {
    console.log('🌐 访问修复后的游戏页面...');
    await page.goto('http://localhost:3001/multiplayer');
    await page.waitForTimeout(5000);
    
    console.log('🔍 检查连接状态...');
    
    const connectionTest = await page.evaluate(() => {
      const statusElement = document.querySelector('*');
      const allText = document.body.textContent;
      
      return {
        hasConnectionSuccess: allText.includes('连接成功') || allText.includes('已连接'),
        hasConnectionFailed: allText.includes('连接服务器失败') || allText.includes('连接失败'),
        hasConnectionInProgress: allText.includes('连接服务器中') || allText.includes('连接中'),
        currentUrl: window.location.href,
        pageText: allText.substring(0, 500) // 前500字符
      };
    });
    
    console.log('\n📊 连接状态检查结果:');
    console.log('页面URL:', connectionTest.currentUrl);
    console.log('连接成功:', connectionTest.hasConnectionSuccess ? '✅' : '❌');
    console.log('连接失败:', connectionTest.hasConnectionFailed ? '❌' : '✅');
    console.log('连接中:', connectionTest.hasConnectionInProgress ? '⏳' : '❌');
    
    // 等待更长时间观察连接状态变化
    console.log('\n⏳ 等待15秒观察连接状态变化...');
    await page.waitForTimeout(15000);
    
    const finalStatus = await page.evaluate(() => {
      const allText = document.body.textContent;
      return {
        hasConnectionSuccess: allText.includes('连接成功') || allText.includes('已连接'),
        hasConnectionFailed: allText.includes('连接服务器失败') || allText.includes('连接失败'),
        hasConnectionInProgress: allText.includes('连接服务器中') || allText.includes('连接中')
      };
    });
    
    console.log('\n📊 最终连接状态:');
    console.log('连接成功:', finalStatus.hasConnectionSuccess ? '✅' : '❌');
    console.log('连接失败:', finalStatus.hasConnectionFailed ? '❌' : '✅');
    console.log('连接中:', finalStatus.hasConnectionInProgress ? '⏳' : '❌');
    
    // 如果连接成功，尝试基本功能
    if (finalStatus.hasConnectionSuccess || !finalStatus.hasConnectionFailed) {
      console.log('\n🎯 连接正常，测试基本功能...');
      
      // 尝试创建房间
      const createRoomBtn = page.locator('button:has-text("创建房间")');
      if (await createRoomBtn.isVisible({ timeout: 2000 })) {
        await createRoomBtn.click();
        await page.waitForTimeout(3000);
        
        const roomCreated = await page.evaluate(() => {
          return document.body.textContent.includes('房间代码') || 
                 document.body.textContent.match(/[A-Z0-9]{6}/);
        });
        
        console.log('  房间创建:', roomCreated ? '✅' : '❌');
        
        if (roomCreated) {
          // 尝试添加AI
          const addAiBtn = page.locator('button:has-text("添加虚拟对手")');
          if (await addAiBtn.isVisible({ timeout: 2000 })) {
            await addAiBtn.click();
            await page.waitForTimeout(3000);
            console.log('  AI添加尝试:', '✅');
          }
        }
      }
    }
    
    // 截图保存
    await page.screenshot({ path: 'fixed-websocket-test.png', fullPage: true });
    console.log('\n📸 修复测试截图已保存');

  } catch (error) {
    console.error('\n❌ 测试出错:', error.message);
  } finally {
    console.log('\n⏸️  页面将保持打开10秒以便观察...');
    await page.waitForTimeout(10000);
    
    await browser.close();
    console.log('🔌 修复后WebSocket连接测试完成');
  }
})();