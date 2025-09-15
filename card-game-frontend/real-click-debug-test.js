/**
 * 真实用户点击调试测试
 * 专门测试4×6=24的完整点击序列
 * 
 * 测试序列：点击4 → 点击× → 点击6 → 点击目标牌24
 */

const { chromium } = require('playwright');

async function runRealClickDebugTest() {
  console.log('🔍 启动真实用户点击调试测试');
  console.log('🎯 测试序列: 点击4 → 点击× → 点击6 → 点击目标牌24\\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 2000, // 慢速以便观察
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监控游戏控制台输出，特别是DEBUG信息
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('TARGET') || text.includes('SELECTION') || text.includes('AUTO SUBMIT')) {
      console.log(`🐛 [控制台] ${text}`);
    }
  });
  
  try {
    // ========== 第1步：快速进入游戏 ==========
    console.log('📍 第1步：快速进入游戏...');
    await quickGameSetup(page);
    
    // ========== 第2步：等待游戏开始 ==========
    console.log('\\n📍 第2步：等待游戏开始...');
    await page.waitForTimeout(8000);
    
    // 截图记录初始状态
    await page.screenshot({ path: 'real-click-test-initial.png' });
    console.log('📸 初始状态截图已保存');
    
    // ========== 第3步：检查游戏状态 ==========
    console.log('\\n📍 第3步：检查当前游戏状态...');
    const gameState = await page.evaluate(() => {
      const bodyText = document.body.textContent;
      
      // 检查是否是我的回合
      const isMyTurn = bodyText.includes('你的回合') || 
                      bodyText.includes('轮到你') ||
                      bodyText.includes('Your turn');
      
      // 获取所有可见的工具牌
      const toolCards = [];
      document.querySelectorAll('img[src*="h"], img[src*="s"], img[src*="c"]').forEach(img => {
        const src = img.src;
        const match = src.match(/([hsc])(\\d+|j)\\.png/);
        if (match) {
          if (match[2] === 'j') {
            toolCards.push('王牌');
          } else {
            toolCards.push(parseInt(match[2]));
          }
        }
      });
      
      // 获取目标牌
      const targetCards = [];
      document.querySelectorAll('img[src*="t"]').forEach(img => {
        const src = img.src;
        const match = src.match(/t(\\d+)\\.png/);
        if (match) {
          targetCards.push(parseInt(match[1]));
        }
      });
      
      return {
        isMyTurn,
        toolCards,
        targetCards
      };
    });
    
    console.log(`  📊 是否我的回合: ${gameState.isMyTurn}`);
    console.log(`  🃏 可用工具牌: [${gameState.toolCards.join(', ')}]`);
    console.log(`  🎯 目标牌: [${gameState.targetCards.join(', ')}]`);
    
    // 检查是否有4、6和24
    const has4 = gameState.toolCards.includes(4);
    const has6 = gameState.toolCards.includes(6);
    const has24 = gameState.targetCards.includes(24);
    
    console.log(`  ✓ 有数字4: ${has4}`);
    console.log(`  ✓ 有数字6: ${has6}`);
    console.log(`  ✓ 有目标24: ${has24}`);
    
    if (!gameState.isMyTurn) {
      console.log('⚠️ 不是我的回合，等待...');
      await page.waitForTimeout(5000);
      // 重新检查
      const newState = await page.evaluate(() => {
        return document.body.textContent.includes('你的回合') || 
               document.body.textContent.includes('轮到你');
      });
      if (!newState) {
        console.log('❌ 仍然不是我的回合，测试结束');
        return;
      }
    }
    
    // ========== 第4步：执行真实点击序列 ==========
    console.log('\\n📍 第4步：开始执行真实点击序列...');
    
    // 步骤4.1：点击数字4
    console.log('  🎴 步骤1: 点击数字4...');
    const card4Success = await clickToolCardByValue(page, 4);
    if (!card4Success) {
      console.log('❌ 无法点击数字4，测试终止');
      return;
    }
    await page.screenshot({ path: 'real-click-test-after-4.png' });
    console.log('  ✅ 数字4点击完成');
    
    await page.waitForTimeout(1500);
    
    // 步骤4.2：点击运算符×
    console.log('  ⚡ 步骤2: 点击运算符×...');
    const multiplySuccess = await clickOperator(page, '×');
    if (!multiplySuccess) {
      console.log('❌ 无法点击运算符×，测试终止');
      return;
    }
    await page.screenshot({ path: 'real-click-test-after-multiply.png' });
    console.log('  ✅ 运算符×点击完成');
    
    await page.waitForTimeout(1500);
    
    // 步骤4.3：点击数字6
    console.log('  🎴 步骤3: 点击数字6...');
    const card6Success = await clickToolCardByValue(page, 6);
    if (!card6Success) {
      console.log('❌ 无法点击数字6，测试终止');
      return;
    }
    await page.screenshot({ path: 'real-click-test-after-6.png' });
    console.log('  ✅ 数字6点击完成');
    
    await page.waitForTimeout(1500);
    
    // 步骤4.4：检查计算器显示
    console.log('  📱 检查计算器显示...');
    const calculatorDisplay = await page.evaluate(() => {
      // 查找计算器显示内容
      const displays = document.querySelectorAll('input[readonly], [class*="display"], [class*="calculator"]');
      for (const display of displays) {
        const text = display.textContent || display.value;
        if (text && (text.includes('4') || text.includes('6') || text.includes('×'))) {
          return text;
        }
      }
      return null;
    });
    
    console.log(`  📊 计算器显示: "${calculatorDisplay}"`);
    
    // 步骤4.5：点击目标牌24
    console.log('  🎯 步骤4: 点击目标牌24...');
    const target24Success = await clickTargetCardByValue(page, 24);
    if (!target24Success) {
      console.log('❌ 无法点击目标牌24，测试终止');
      return;
    }
    await page.screenshot({ path: 'real-click-test-after-target24.png' });
    console.log('  ✅ 目标牌24点击完成');
    
    await page.waitForTimeout(3000);
    
    // ========== 第5步：检查结果 ==========
    console.log('\\n📍 第5步：检查操作结果...');
    
    // 检查是否有成功获得的反馈
    const result = await page.evaluate(() => {
      const text = document.body.textContent;
      return {
        hasSuccess: text.includes('获得') || text.includes('成功') || text.includes('correct') || text.includes('赢得'),
        hasScore: text.includes('分数') || text.includes('score'),
        hasError: text.includes('错误') || text.includes('失败') || text.includes('error'),
        fullText: text.substring(0, 500) // 获取部分页面文本用于调试
      };
    });
    
    console.log('\\n📋 操作结果:');
    console.log(`  ✅ 成功获得目标牌: ${result.hasSuccess}`);
    console.log(`  📊 分数更新: ${result.hasScore}`);
    console.log(`  ❌ 出现错误: ${result.hasError}`);
    
    if (!result.hasSuccess) {
      console.log('\\n⚠️ 没有成功获得目标牌24，可能的原因:');
      console.log('  1. 计算逻辑验证失败 (4×6≠24?)');
      console.log('  2. 点击序列不完整');
      console.log('  3. 游戏状态异常');
      console.log('\\n页面内容片段:');
      console.log(`"${result.fullText.substring(0, 200)}..."`);
    } else {
      console.log('\\n🎉 成功！4×6=24 的操作正确执行了！');
    }
    
    // 最终截图
    await page.screenshot({ path: 'real-click-test-final.png' });
    console.log('📸 最终状态截图已保存');
    
    console.log('\\n🔄 浏览器将保持开启10秒供手动检查...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error(`❌ 真实点击测试异常: ${error.message}`);
    await page.screenshot({ path: 'real-click-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\\n👋 真实用户点击调试测试结束');
  }
}

// 快速游戏设置
async function quickGameSetup(page) {
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);
  
  const battleLink = page.locator('a[href="/multiplayer"]').first();
  if (await battleLink.isVisible()) {
    await battleLink.click();
    await page.waitForTimeout(2000);
  }
  
  const usernameInput = page.locator('input').first();
  if (await usernameInput.isVisible()) {
    await usernameInput.fill('真实点击测试');
    const startBtn = page.locator('button:has-text("开始")').first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(2000);
    }
  }
  
  const lobby = page.locator('text=大厅').first();
  if (await lobby.isVisible()) {
    await lobby.click();
    await page.waitForTimeout(1000);
  }
  
  const createRoomBtn = page.locator('button:has-text("创建房间")').first();
  if (await createRoomBtn.isVisible()) {
    await createRoomBtn.click();
    await page.waitForTimeout(2000);
  }
  
  // 快速添加3个AI
  for (let i = 0; i < 3; i++) {
    const addAIButton = page.locator('text=🤖 添加AI玩家').first();
    if (await addAIButton.isVisible({ timeout: 3000 })) {
      await addAIButton.click();
      await page.waitForTimeout(1500);
    }
  }
  
  const startGameBtn = page.locator('button:has-text("🚀 开始游戏")').first();
  if (await startGameBtn.isVisible({ timeout: 5000 })) {
    await startGameBtn.click();
    await page.waitForTimeout(3000);
  }
}

// 根据数值点击工具牌
async function clickToolCardByValue(page, value) {
  const selectors = [
    `img[src*="h${value}"], img[src*="s${value}"], img[src*="c${value}"]`,
    `img[alt*="${value}"]`,
    `.hand-card:has-text("${value}")`,
    `[data-testid*="card"]:has-text("${value}")`,
    `.cursor-pointer:has-text("${value}")`
  ];
  
  for (const selector of selectors) {
    try {
      const card = page.locator(selector).first();
      if (await card.isVisible({ timeout: 2000 })) {
        console.log(`    🎯 找到工具牌${value}，使用选择器: ${selector}`);
        await card.click();
        return true;
      }
    } catch (e) {
      // 继续尝试下一个选择器
    }
  }
  
  console.log(`    ❌ 未找到工具牌${value}`);
  return false;
}

// 点击运算符
async function clickOperator(page, operator) {
  try {
    const operatorBtn = page.locator(`button:has-text("${operator}")`).first();
    if (await operatorBtn.isVisible({ timeout: 3000 })) {
      console.log(`    🎯 找到运算符${operator}`);
      await operatorBtn.click();
      return true;
    } else {
      console.log(`    ❌ 运算符${operator}不可见`);
      return false;
    }
  } catch (error) {
    console.log(`    ❌ 点击运算符${operator}异常: ${error.message}`);
    return false;
  }
}

// 根据数值点击目标牌
async function clickTargetCardByValue(page, value) {
  const selectors = [
    `img[src*="t${value}"]`,
    `[data-testid*="target"]:has-text("${value}")`,
    `[class*="target"]:has-text("${value}")`,
    `.cursor-pointer:has-text("${value}")`
  ];
  
  for (const selector of selectors) {
    try {
      const card = page.locator(selector).first();
      if (await card.isVisible({ timeout: 2000 })) {
        console.log(`    🎯 找到目标牌${value}，使用选择器: ${selector}`);
        await card.click();
        return true;
      }
    } catch (e) {
      // 继续尝试下一个选择器
    }
  }
  
  console.log(`    ❌ 未找到目标牌${value}`);
  return false;
}

runRealClickDebugTest().catch(console.error);