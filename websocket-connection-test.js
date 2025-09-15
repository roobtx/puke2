const { chromium } = require('playwright');

console.log('🔌 WebSocket连接诊断测试');
console.log('============================================================');

(async () => {
  const browser = await chromium.launch({ 
    headless: false,
    viewport: { width: 1200, height: 800 }
  });
  
  const context = await browser.newContext();
  const page = await context.newPage();
  
  // 监听控制台日志
  page.on('console', msg => {
    console.log(`[浏览器控制台] ${msg.type()}: ${msg.text()}`);
  });
  
  // 监听网络错误
  page.on('response', response => {
    if (!response.ok()) {
      console.log(`[网络错误] ${response.status()} ${response.url()}`);
    }
  });
  
  // 监听JS错误
  page.on('pageerror', error => {
    console.log(`[JS错误] ${error.message}`);
  });

  try {
    console.log('🌐 访问多人游戏页面...');
    await page.goto('http://localhost:3000/multiplayer');
    await page.waitForTimeout(5000);
    
    console.log('🔍 检查页面连接状态...');
    
    // 检查WebSocket连接状态
    const connectionStatus = await page.evaluate(() => {
      // 查找页面上的连接状态指示
      const statusElements = document.querySelectorAll('*');
      const statusTexts = [];
      
      for (const elem of statusElements) {
        const text = elem.textContent || '';
        if (text.includes('连接') || text.includes('失败') || text.includes('成功') || text.includes('状态')) {
          statusTexts.push(text.trim());
        }
      }
      
      return {
        statusTexts: statusTexts.slice(0, 10),
        url: window.location.href,
        hasSocketIO: typeof window.io !== 'undefined',
        networkErrors: window.performance && window.performance.getEntriesByType ? 
                      window.performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400) : []
      };
    });
    
    console.log('\n📊 连接状态诊断结果:');
    console.log('页面URL:', connectionStatus.url);
    console.log('Socket.IO可用:', connectionStatus.hasSocketIO);
    console.log('\n状态文本:');
    connectionStatus.statusTexts.forEach(text => {
      if (text.length > 0 && text.length < 100) {
        console.log(`  "${text}"`);
      }
    });
    
    if (connectionStatus.networkErrors.length > 0) {
      console.log('\n❌ 网络错误:');
      connectionStatus.networkErrors.forEach(error => {
        console.log(`  ${error.name}: ${error.responseStatus}`);
      });
    }
    
    // 手动测试WebSocket连接
    console.log('\n🧪 手动测试WebSocket连接...');
    const manualTest = await page.evaluate(async () => {
      try {
        // 直接测试Socket.IO连接
        return new Promise((resolve) => {
          const script = document.createElement('script');
          script.src = '/socket.io/socket.io.js';
          script.onload = () => {
            try {
              const socket = io('http://localhost:3003', {
                timeout: 5000,
                transports: ['websocket', 'polling']
              });
              
              let connected = false;
              let error = null;
              
              socket.on('connect', () => {
                connected = true;
                socket.disconnect();
                resolve({ success: true, connected: true });
              });
              
              socket.on('connect_error', (err) => {
                error = err.message;
                resolve({ success: false, connected: false, error });
              });
              
              setTimeout(() => {
                if (!connected) {
                  socket.disconnect();
                  resolve({ success: false, connected: false, error: error || 'Timeout' });
                }
              }, 5000);
              
            } catch (e) {
              resolve({ success: false, error: e.message });
            }
          };
          
          script.onerror = () => {
            resolve({ success: false, error: 'Socket.IO script load failed' });
          };
          
          document.head.appendChild(script);
        });
      } catch (e) {
        return { success: false, error: e.message };
      }
    });
    
    console.log('\n🔌 手动WebSocket测试结果:');
    console.log('连接成功:', manualTest.success);
    console.log('已连接:', manualTest.connected);
    if (manualTest.error) {
      console.log('错误信息:', manualTest.error);
    }
    
    // 检查具体的错误信息
    await page.waitForTimeout(2000);
    
    const errorElements = await page.locator('text=/失败|错误|Error|Failed/i').all();
    if (errorElements.length > 0) {
      console.log('\n❌ 页面错误信息:');
      for (const elem of errorElements.slice(0, 5)) {
        const text = await elem.textContent();
        if (text && text.length < 200) {
          console.log(`  "${text}"`);
        }
      }
    }
    
    // 截图保存当前状态
    await page.screenshot({ path: 'websocket-diagnosis.png', fullPage: true });
    console.log('\n📸 诊断截图已保存为 websocket-diagnosis.png');

  } catch (error) {
    console.error('\n❌ 诊断测试出错:', error.message);
  } finally {
    console.log('\n⏸️  页面将保持打开15秒以便观察...');
    await page.waitForTimeout(15000);
    
    await browser.close();
    console.log('🔌 WebSocket连接诊断完成');
  }
})();