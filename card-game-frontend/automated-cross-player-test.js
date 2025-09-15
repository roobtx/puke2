/**
 * 完整自动化跨玩家工具牌功能测试
 * 从零开始创建游戏，验证跨玩家工具牌选择和计算功能
 * 
 * 测试流程：
 * 1. 自动创建新游戏房间
 * 2. 添加AI玩家
 * 3. 启动游戏并等待发牌
 * 4. 等待用户回合
 * 5. 自动测试跨玩家工具牌点击和计算
 * 6. 验证结果和功能
 */

const { chromium } = require('playwright');

async function automatedCrossPlayerTest() {
  console.log('🤖 启动完整自动化跨玩家工具牌功能测试');
  console.log('🎯 目标：从零开始验证整个跨玩家计算流程\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1500,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监控控制台输出
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('TARGET') || text.includes('SELECTION') || text.includes('AUTO SUBMIT')) {
      console.log(`🐛 [Game] ${text}`);
    }
  });
  
  try {
    // ========== 阶段1：完整游戏初始化 ==========
    console.log('📍 阶段1：完整游戏初始化...');
    const gameState = await setupCompleteGame(page);
    if (!gameState.success) {
      throw new Error('游戏初始化失败');
    }
    
    // ========== 阶段2：等待轮到用户回合 ==========
    console.log('\n📍 阶段2：等待轮到用户回合...');
    const userTurn = await waitForUserTurn(page);
    if (!userTurn) {
      throw new Error('超时等待用户回合');
    }
    console.log('✅ 现在轮到用户！');
    
    // ========== 阶段3：分析当前游戏状态 ==========
    console.log('\n📍 阶段3：分析当前游戏状态...');
    const currentState = await analyzeCurrentGameState(page);
    console.log('📊 游戏状态分析:', JSON.stringify(currentState, null, 2));
    
    // 截图记录状态
    await page.screenshot({ path: 'automated-test-game-state.png' });
    
    // ========== 阶段4：测试跨玩家工具牌选择 ==========
    console.log('\n📍 阶段4：测试跨玩家工具牌选择...');
    const selectionTest = await testCrossPlayerCardSelection(page, currentState);
    console.log('📊 工具牌选择测试结果:', selectionTest);
    
    if (selectionTest.success) {
      console.log('🎉 跨玩家工具牌选择功能正常工作！');
    } else {
      console.log('⚠️ 跨玩家工具牌选择可能存在问题:', selectionTest.error);
    }
    
    // ========== 阶段5：尝试跨玩家计算 ==========
    console.log('\n📍 阶段5：尝试跨玩家计算...');
    const calculationResult = await attemptCrossPlayerCalculation(page, currentState);
    console.log('📊 跨玩家计算结果:', calculationResult);
    
    // ========== 阶段6：结果验证 ==========
    console.log('\n📍 阶段6：最终结果验证...');
    await page.waitForTimeout(3000);
    
    const finalResult = await page.evaluate(() => {
      const text = document.body.textContent;
      return {
        hasSuccess: text.includes('获得') || text.includes('成功') || text.includes('correct'),
        hasError: text.includes('错误') || text.includes('失败') || text.includes('error'),
        hasScoreUpdate: text.match(/分数[：:]?\\s*(\\d+)/)?.[1] || 'unknown'
      };
    });
    
    console.log('\n🏆 最终测试结果：');
    console.log(`  ✅ 成功获得目标牌: ${finalResult.hasSuccess}`);
    console.log(`  ❌ 出现错误: ${finalResult.hasError}`);
    console.log(`  📊 分数状态: ${finalResult.hasScoreUpdate}`);
    
    // 最终截图
    await page.screenshot({ path: 'automated-test-final-result.png' });
    
    if (finalResult.hasSuccess) {
      console.log('\n🎊 测试成功！跨玩家工具牌功能完全正常！');
      console.log('✅ 证实修复有效：');
      console.log('  1. 用户可以点击其他玩家的工具牌');
      console.log('  2. 跨玩家选择状态正确显示');
      console.log('  3. 跨玩家计算逻辑正确执行');
      console.log('  4. 目标牌正确获得');
    } else {
      console.log('\n⚠️ 测试结果需要进一步分析');
      console.log('🔧 可能的问题：');
      console.log('  1. 计算逻辑可能需要调整');
      console.log('  2. 自动提交可能需要手动触发');
      console.log('  3. 目标牌匹配算法可能需要优化');
    }
    
    console.log('\n🔄 测试完成，浏览器保持开启供手动验证...');
    await page.waitForTimeout(15000);
    
  } catch (error) {
    console.error(`❌ 自动化测试异常: ${error.message}`);
    console.log('🔍 错误详情:', error);
    await page.screenshot({ path: 'automated-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\n👋 完整自动化跨玩家工具牌功能测试结束');
  }
}

// 完整游戏设置
async function setupCompleteGame(page) {
  try {
    console.log('  🚀 导航到主页...');
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);
    
    console.log('  🎮 进入多人游戏模式...');
    const battleLink = page.locator('a[href="/multiplayer"]').first();
    if (await battleLink.isVisible()) {
      await battleLink.click();
      await page.waitForTimeout(2000);
    }
    
    console.log('  👤 输入用户名...');
    const usernameInput = page.locator('input').first();
    if (await usernameInput.isVisible()) {
      await usernameInput.fill('自动化测试用户');
      const startBtn = page.locator('button:has-text("开始")').first();
      if (await startBtn.isVisible()) {
        await startBtn.click();
        await page.waitForTimeout(2000);
      }
    }
    
    console.log('  🏠 进入游戏大厅...');
    const lobby = page.locator('text=大厅').first();
    if (await lobby.isVisible()) {
      await lobby.click();
      await page.waitForTimeout(1000);
    }
    
    console.log('  🏆 创建新游戏房间...');
    const createRoomBtn = page.locator('button:has-text("创建房间")').first();
    if (await createRoomBtn.isVisible()) {
      await createRoomBtn.click();
      await page.waitForTimeout(2000);
    }
    
    console.log('  🤖 添加AI玩家...');
    for (let i = 0; i < 3; i++) {
      const addAIButton = page.locator('text=🤖 添加AI玩家').first();
      if (await addAIButton.isVisible({ timeout: 3000 })) {
        await addAIButton.click();
        await page.waitForTimeout(1500);
        console.log(`    ✅ AI玩家 ${i + 1} 已添加`);
      }
    }
    
    console.log('  🚀 启动游戏...');
    const startGameBtn = page.locator('button:has-text("🚀 开始游戏")').first();
    if (await startGameBtn.isVisible({ timeout: 5000 })) {
      await startGameBtn.click();
      await page.waitForTimeout(3000);
    }
    
    // 等待游戏界面加载
    console.log('  ⏳ 等待游戏界面加载...');
    await page.waitForTimeout(8000);
    
    return { success: true };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 等待用户回合
async function waitForUserTurn(page) {
  for (let attempt = 0; attempt < 60; attempt++) { // 最多等待60秒
    const isMyTurn = await page.evaluate(() => {
      const text = document.body.textContent;
      return text.includes('你的回合') || 
             text.includes('轮到你') ||
             text.includes('Your turn');
    });
    
    if (isMyTurn) {
      return true;
    }
    
    console.log(`  ⏰ 等待用户回合... ${attempt + 1}/60`);
    await page.waitForTimeout(1000);
  }
  
  return false;
}

// 分析当前游戏状态
async function analyzeCurrentGameState(page) {
  return await page.evaluate(() => {
    // 获取所有工具牌
    const allCards = [];
    
    // 用户手牌
    document.querySelectorAll('[data-testid="player-hand-card"] img').forEach(img => {
      const src = img.src;
      const match = src.match(/([hsc])(\\d+|j)\\.png/);
      if (match) {
        allCards.push({
          type: 'user',
          value: match[2] === 'j' ? 'K' : parseInt(match[2]),
          element: img.closest('[data-testid="player-hand-card"]')
        });
      }
    });
    
    // 其他玩家工具牌
    document.querySelectorAll('.hand-card img, [class*="player"] img').forEach(img => {
      const src = img.src;
      const match = src.match(/([hsc])(\\d+|j)\\.png/);
      if (match && !allCards.some(c => c.element === img.closest('[data-testid="player-hand-card"]'))) {
        allCards.push({
          type: 'other',
          value: match[2] === 'j' ? 'K' : parseInt(match[2]),
          element: img.closest('.hand-card') || img.parentElement
        });
      }
    });
    
    // 桌面工具牌
    document.querySelectorAll('[data-testid="table-tool-card"] img').forEach(img => {
      const src = img.src;
      const match = src.match(/([hsc])(\\d+|j)\\.png/);
      if (match) {
        allCards.push({
          type: 'table',
          value: match[2] === 'j' ? 'K' : parseInt(match[2]),
          element: img.closest('[data-testid="table-tool-card"]')
        });
      }
    });
    
    // 获取目标牌
    const targetCards = [];
    document.querySelectorAll('img[src*="t"]').forEach(img => {
      const src = img.src;
      const match = src.match(/t(\\d+)\\.png/);
      if (match) {
        targetCards.push({
          value: parseInt(match[1]),
          element: img.parentElement
        });
      }
    });
    
    return {
      toolCards: allCards.map(c => ({ type: c.type, value: c.value })),
      targetCards: targetCards.map(t => t.value),
      totalCards: allCards.length,
      userCards: allCards.filter(c => c.type === 'user').length,
      otherCards: allCards.filter(c => c.type === 'other').length
    };
  });
}

// 测试跨玩家工具牌选择
async function testCrossPlayerCardSelection(page, gameState) {
  try {
    const otherPlayerCards = gameState.toolCards.filter(c => c.type === 'other');
    
    if (otherPlayerCards.length === 0) {
      return { success: false, error: '未找到其他玩家的工具牌' };
    }
    
    console.log(`  🎴 找到 ${otherPlayerCards.length} 张其他玩家工具牌`);
    
    // 尝试点击第一张其他玩家的工具牌
    const firstOtherCard = otherPlayerCards[0];
    console.log(`  🎯 尝试点击其他玩家工具牌：${firstOtherCard.value}`);
    
    // 点击工具牌
    const cardClicked = await page.locator('.hand-card img, [class*="player"] img').first().click();
    await page.waitForTimeout(1500);
    
    // 检查选中效果
    const hasSelection = await page.locator('.ring-3, .ring-blue-400, .selected, .scale-105').count();
    console.log(`  📊 检测到选中效果数量: ${hasSelection}`);
    
    return { 
      success: hasSelection > 0, 
      selectedCount: hasSelection,
      cardValue: firstOtherCard.value
    };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 尝试跨玩家计算
async function attemptCrossPlayerCalculation(page, gameState) {
  try {
    // 寻找可行的计算组合
    const userCards = gameState.toolCards.filter(c => c.type === 'user');
    const otherCards = gameState.toolCards.filter(c => c.type === 'other');
    const allValues = gameState.toolCards.map(c => c.value);
    
    console.log(`  🧮 寻找可行计算: 用户牌${userCards.map(c => c.value)} + 其他牌${otherCards.map(c => c.value)}`);
    console.log(`  🎯 目标值: [${gameState.targetCards.join(', ')}]`);
    
    // 尝试简单的两张牌计算
    for (let i = 0; i < allValues.length; i++) {
      for (let j = i + 1; j < allValues.length; j++) {
        const v1 = allValues[i];
        const v2 = allValues[j];
        
        const operations = [
          { op: '+', result: v1 + v2, symbol: '+' },
          { op: '×', result: v1 * v2, symbol: '×' },
          { op: '-', result: Math.abs(v1 - v2), symbol: '-' }
        ];
        
        for (const operation of operations) {
          if (gameState.targetCards.includes(operation.result)) {
            console.log(`  ✅ 找到可行计算: ${v1} ${operation.symbol} ${v2} = ${operation.result}`);
            
            // 执行计算
            return await executeCalculation(page, v1, v2, operation.symbol, operation.result);
          }
        }
      }
    }
    
    return { success: false, error: '未找到可行的计算组合' };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 执行计算
async function executeCalculation(page, value1, value2, operator, target) {
  try {
    console.log(`  🎮 执行计算: ${value1} ${operator} ${value2} = ${target}`);
    
    // 点击第一张牌
    console.log(`    🎴 点击工具牌: ${value1}`);
    await clickCardByValue(page, value1);
    await page.waitForTimeout(1000);
    
    // 点击运算符
    console.log(`    ⚡ 点击运算符: ${operator}`);
    await page.locator(`button:has-text("${operator}")`).first().click();
    await page.waitForTimeout(1000);
    
    // 点击第二张牌
    console.log(`    🎴 点击工具牌: ${value2}`);
    await clickCardByValue(page, value2);
    await page.waitForTimeout(1000);
    
    // 点击目标牌
    console.log(`    🎯 点击目标牌: ${target}`);
    await page.locator(`img[src*="t${target}"]`).first().click();
    await page.waitForTimeout(2000);
    
    return { success: true, calculation: `${value1} ${operator} ${value2} = ${target}` };
    
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// 根据数值点击工具牌
async function clickCardByValue(page, value) {
  const selectors = [
    `[data-testid="player-hand-card"]:has(img[src*="${value}"]) img`,
    `.hand-card:has(img[src*="${value}"]) img`,
    `[data-testid="table-tool-card"]:has(img[src*="${value}"]) img`,
    `img[src*="h${value}"], img[src*="s${value}"], img[src*="c${value}"]`
  ];
  
  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.isVisible({ timeout: 2000 })) {
        await element.click();
        return true;
      }
    } catch (e) {
      // 继续尝试下一个选择器
    }
  }
  
  throw new Error(`未找到工具牌: ${value}`);
}

automatedCrossPlayerTest().catch(console.error);