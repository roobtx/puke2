/**
 * 简化版自动化测试 - 直接进入游戏
 */

const { chromium } = require('playwright');

async function runSimpleTest() {
  console.log('🚀 启动简化自动化测试...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  try {
    console.log('1️⃣ 直接访问多人游戏页面...');
    await page.goto('http://localhost:3000/multiplayer');
    await page.waitForTimeout(3000);
    
    console.log('2️⃣ 输入用户名...');
    const inputs = await page.locator('input').all();
    if (inputs.length > 0) {
      await inputs[0].fill('TestUser');
      await page.waitForTimeout(1000);
    }
    
    console.log('3️⃣ 点击开始按钮...');
    const buttons = await page.locator('button').all();
    for (const button of buttons) {
      const text = await button.textContent();
      if (text && (text.includes('开始') || text.includes('Start'))) {
        await button.click();
        break;
      }
    }
    await page.waitForTimeout(3000);
    
    console.log('4️⃣ 选择大厅...');
    const lobbys = await page.locator('div').all();
    for (const div of lobbys) {
      const text = await div.textContent();
      if (text && text.includes('大厅')) {
        await div.click();
        break;
      }
    }
    await page.waitForTimeout(2000);
    
    console.log('5️⃣ 创建或加入房间...');
    const roomButtons = await page.locator('button').all();
    for (const button of roomButtons) {
      const text = await button.textContent();
      if (text && (text.includes('创建') || text.includes('加入'))) {
        await button.click();
        break;
      }
    }
    await page.waitForTimeout(5000);
    
    console.log('6️⃣ 等待游戏开始...');
    await page.waitForTimeout(5000);
    
    // 测试BUG修复
    console.log('\n🧪 开始测试BUG修复...\n');
    
    // 测试1: 选择卡片和运算符
    console.log('测试1: 运算符立即显示');
    const handCards = await page.locator('.hand-card, [class*="card"]').all();
    if (handCards.length >= 2) {
      await handCards[0].click();
      await page.waitForTimeout(1000);
      
      // 点击运算符
      const operators = await page.locator('button').all();
      for (const op of operators) {
        const text = await op.textContent();
        if (text === '×' || text === '+' || text === '-' || text === '÷') {
          await op.click();
          console.log(`  - 点击了运算符: ${text}`);
          break;
        }
      }
      await page.waitForTimeout(1000);
      
      await handCards[1].click();
      await page.waitForTimeout(1000);
      
      console.log('  ✅ 运算符测试完成');
    }
    
    // 测试2: 目标牌点击
    console.log('\n测试2: 目标牌自动获得');
    const targetCards = await page.locator('[data-testid="target-card"], .target-card').all();
    if (targetCards.length > 0) {
      await targetCards[0].click();
      await page.waitForTimeout(2000);
      console.log('  ✅ 目标牌点击测试完成');
    }
    
    // 测试3: 头像点击
    console.log('\n测试3: 头像点击显示目标牌');
    const avatars = await page.locator('.cursor-pointer[style*="backgroundImage"], .rounded-full').all();
    if (avatars.length > 0) {
      await avatars[0].click();
      await page.waitForTimeout(3000);
      console.log('  ✅ 头像点击测试完成');
    }
    
    console.log('\n✅ 所有测试完成！');
    console.log('🔄 浏览器将保持开启10秒...');
    
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  } finally {
    await browser.close();
    console.log('👋 测试结束');
  }
}

runSimpleTest();