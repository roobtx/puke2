const { chromium } = require('playwright');

async function simpleTest() {
  console.log('启动简化测试...');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const context = await browser.newContext({
      viewport: { width: 475, height: 950 } // 竖屏手机模式
    });
    
    const page = await context.newPage();
    
    // 监听控制台日志
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.text().includes('AI') || msg.text().includes('[TURN]') || msg.text().includes('[DEBUG]')) {
        console.log(`[浏览器] ${msg.type()}: ${msg.text()}`);
      }
    });
    
    console.log('访问游戏首页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(3000);
    
    // 尝试手动创建房间 - 通过多种方式
    console.log('尝试创建房间...');
    
    try {
      // 方法1: 查找并点击创建房间相关按钮
      const buttons = await page.$$('button');
      console.log(`找到 ${buttons.length} 个按钮`);
      
      for (let i = 0; i < buttons.length; i++) {
        const buttonText = await buttons[i].textContent();
        console.log(`按钮 ${i+1}: "${buttonText}"`);
        
        if (buttonText && buttonText.includes('创建')) {
          console.log(`点击创建按钮: "${buttonText}"`);
          await buttons[i].click();
          await page.waitForTimeout(2000);
          break;
        }
      }
      
      // 检查是否成功进入游戏界面
      await page.waitForTimeout(3000);
      
      // 查找房间号或其他游戏界面元素
      const roomCodeElement = await page.$('text=房间号').catch(() => null);
      const gameElements = await page.$$('[data-testid="hand-card"]');
      
      if (roomCodeElement || gameElements.length > 0) {
        console.log('✅ 成功进入游戏界面！');
        console.log(`手牌数量: ${gameElements.length}`);
        
        // 如果有手牌，测试选择功能
        if (gameElements.length > 0) {
          console.log('测试卡牌选择...');
          await gameElements[0].click();
          await page.waitForTimeout(1000);
          
          const selectedCards = await page.$$('.ring-2, .-translate-y-2, .scale-125');
          console.log(`选中的卡牌数量: ${selectedCards.length}`);
        }
        
        // 等待AI行为
        console.log('等待AI行为观察...');
        await page.waitForTimeout(10000);
        
      } else {
        console.log('❌ 未能进入游戏界面');
        
        // 截图当前页面查看状态
        await page.screenshot({ path: 'debug_current_page.png' });
        console.log('已保存当前页面截图: debug_current_page.png');
        
        // 打印当前页面的所有文本内容
        const pageText = await page.textContent('body');
        console.log('页面内容预览:', pageText.substring(0, 500) + '...');
      }
      
    } catch (error) {
      console.error('测试过程出错:', error.message);
    }
    
    // 最终截图
    await page.screenshot({ path: 'simple_test_result.png', fullPage: true });
    console.log('已保存测试结果截图: simple_test_result.png');
    
  } catch (error) {
    console.error('测试错误:', error.message);
  } finally {
    console.log('关闭浏览器...');
    await browser.close();
  }
}

simpleTest().catch(console.error);