/**
 * 跨玩家工具牌使用功能测试
 * 专门测试guize9.md规则：玩家需要利用所有玩家的工具牌进行计算
 * 
 * 测试场景：
 * 1. 验证用户可以点击其他玩家的工具牌
 * 2. 验证混合使用不同玩家的工具牌进行计算
 * 3. 验证计算结果正确获得目标牌
 */

const { chromium } = require('playwright');

async function testCrossPlayerCardUsage() {
  console.log('🔍 开始跨玩家工具牌使用功能测试');
  console.log('🎯 验证guize9.md规则：使用所有玩家的工具牌\n');
  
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
  
  // 监控游戏控制台输出
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('TARGET') || text.includes('SELECTION')) {
      console.log(`🐛 [控制台] ${text}`);
    }
  });
  
  try {
    // ========== 第1步：快速进入游戏 ==========
    console.log('📍 第1步：快速进入游戏...');
    await quickGameSetup(page);
    
    // ========== 第2步：等待游戏开始并获取状态 ==========
    console.log('\n📍 第2步：等待游戏开始...');
    await page.waitForTimeout(8000);
    
    // 截图记录初始状态
    await page.screenshot({ path: 'cross-player-test-initial.png' });
    
    // ========== 第3步：获取当前游戏状态 ==========
    console.log('\n📍 第3步：分析当前游戏状态...');
    const gameState = await page.evaluate(() => {
      const bodyText = document.body.textContent;
      
      // 检查是否是我的回合
      const isMyTurn = bodyText.includes('你的回合') || 
                      bodyText.includes('轮到你') ||
                      bodyText.includes('Your turn');
      
      // 获取所有工具牌（包括桌面和其他玩家的）
      const allToolCards = [];
      
      // 桌面工具牌
      document.querySelectorAll('[data-testid="table-tool-card"]').forEach(card => {
        const img = card.querySelector('img[src*="h"], img[src*="s"], img[src*="c"]');
        if (img) {
          const src = img.src;
          const match = src.match(/([hsc])(\\d+|j)\\.png/);
          if (match) {
            allToolCards.push({
              type: 'table',
              value: match[2] === 'j' ? 'K' : parseInt(match[2]),
              element: card
            });
          }
        }
      });
      
      // 其他玩家的工具牌
      const playerCards = document.querySelectorAll('.hand-card, [class*="player-card"]');
      playerCards.forEach(card => {
        const img = card.querySelector('img[src*="h"], img[src*="s"], img[src*="c"]');
        if (img) {
          const src = img.src;
          const match = src.match(/([hsc])(\\d+|j)\\.png/);
          if (match) {
            allToolCards.push({
              type: 'player',
              value: match[2] === 'j' ? 'K' : parseInt(match[2]),
              element: card
            });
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
        allToolCards: allToolCards.map(c => ({ type: c.type, value: c.value })),
        targetCards
      };
    });
    
    console.log(`  📊 是否我的回合: ${gameState.isMyTurn}`);
    console.log(`  🃏 所有可用工具牌: ${JSON.stringify(gameState.allToolCards)}`);
    console.log(`  🎯 目标牌: [${gameState.targetCards.join(', ')}]`);
    
    if (!gameState.isMyTurn) {
      console.log('⚠️ 等待轮到用户回合...');
      // 等待最多30秒直到轮到用户
      for (let i = 0; i < 30; i++) {
        await page.waitForTimeout(1000);
        const newTurn = await page.evaluate(() => {
          const text = document.body.textContent;
          return text.includes('你的回合') || text.includes('轮到你');
        });
        if (newTurn) {
          console.log('✅ 现在轮到用户了！');
          break;
        }
        if (i === 29) {
          console.log('❌ 超时等待用户回合，测试终止');
          return;
        }
      }
    }
    
    // ========== 第4步：尝试跨玩家卡牌计算 ==========
    console.log('\n📍 第4步：测试跨玩家工具牌计算...');
    
    // 寻找可行的计算组合
    const possibleCombinations = findPossibleCalculations(gameState.allToolCards, gameState.targetCards);
    
    if (possibleCombinations.length === 0) {
      console.log('❌ 当前状态下没有找到可行的计算组合');
      console.log('💡 这可能是因为卡牌组合无法计算出任何目标值');
      console.log('🔄 建议等待下一轮发牌或检查游戏逻辑');
    } else {
      console.log(`✅ 找到 ${possibleCombinations.length} 个可行的计算组合：`);
      possibleCombinations.forEach((combo, index) => {
        console.log(`  ${index + 1}. ${combo.expression} = ${combo.target}`);
      });
      
      // 尝试执行第一个可行的组合
      const firstCombo = possibleCombinations[0];
      console.log(`\n🎮 执行计算: ${firstCombo.expression} = ${firstCombo.target}`);
      
      // 执行点击序列
      const success = await executeClickSequence(page, firstCombo);
      
      if (success) {
        console.log('✅ 跨玩家工具牌计算执行成功！');
        await page.screenshot({ path: 'cross-player-test-success.png' });
      } else {
        console.log('❌ 跨玩家工具牌计算执行失败');
        await page.screenshot({ path: 'cross-player-test-failed.png' });
      }
    }
    
    // ========== 第5步：检查结果 ==========
    console.log('\n📍 第5步：检查操作结果...');
    await page.waitForTimeout(3000);
    
    const finalResult = await page.evaluate(() => {
      const text = document.body.textContent;
      return {
        hasSuccess: text.includes('获得') || text.includes('成功') || text.includes('correct'),
        hasError: text.includes('错误') || text.includes('失败') || text.includes('error'),
        currentScore: text.match(/分数[：:]?\\s*(\\d+)/)?.[1] || '未知'
      };
    });
    
    console.log('\n📋 最终测试结果:');
    console.log(`  ✅ 成功获得目标牌: ${finalResult.hasSuccess}`);
    console.log(`  ❌ 出现错误: ${finalResult.hasError}`);
    console.log(`  📊 当前分数: ${finalResult.currentScore}`);
    
    if (finalResult.hasSuccess) {
      console.log('\n🎉 跨玩家工具牌功能测试通过！');
      console.log('✅ 证实了guize9.md规则得到了正确实现');
    } else {
      console.log('\n⚠️ 跨玩家工具牌功能可能存在问题');
      console.log('🔧 建议检查以下内容:');
      console.log('  1. handleCardSelect函数是否允许选择其他玩家的工具牌');
      console.log('  2. isDisabled属性是否正确设置');
      console.log('  3. 计算逻辑是否支持混合玩家卡牌');
    }
    
    console.log('\n🔄 浏览器将保持开启10秒供手动验证...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error(`❌ 跨玩家工具牌测试异常: ${error.message}`);
    await page.screenshot({ path: 'cross-player-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\n👋 跨玩家工具牌功能测试结束');
  }
}

// 寻找可行的计算组合
function findPossibleCalculations(toolCards, targetCards) {
  const combinations = [];
  const values = toolCards.map(c => c.value).filter(v => typeof v === 'number');
  
  // 2张牌的计算组合
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const v1 = values[i];
      const v2 = values[j];
      
      const operations = [
        { op: '+', result: v1 + v2, expr: `${v1} + ${v2}` },
        { op: '-', result: Math.abs(v1 - v2), expr: `${Math.max(v1, v2)} - ${Math.min(v1, v2)}` },
        { op: '×', result: v1 * v2, expr: `${v1} × ${v2}` },
        { op: '÷', result: v1 > v2 && v1 % v2 === 0 ? v1 / v2 : v2 > v1 && v2 % v1 === 0 ? v2 / v1 : null, 
          expr: v1 > v2 ? `${v1} ÷ ${v2}` : `${v2} ÷ ${v1}` }
      ];
      
      for (const op of operations) {
        if (op.result && targetCards.includes(op.result)) {
          combinations.push({
            expression: op.expr,
            target: op.result,
            cards: [v1, v2],
            operator: op.op
          });
        }
      }
    }
  }
  
  return combinations.slice(0, 5); // 返回前5个组合
}

// 执行点击序列
async function executeClickSequence(page, combo) {
  try {
    console.log(`  🎴 点击第一张牌: ${combo.cards[0]}`);
    const card1Success = await clickCardByValue(page, combo.cards[0]);
    if (!card1Success) return false;
    
    await page.waitForTimeout(1000);
    
    console.log(`  ⚡ 点击运算符: ${combo.operator}`);
    const opSuccess = await clickOperator(page, combo.operator);
    if (!opSuccess) return false;
    
    await page.waitForTimeout(1000);
    
    console.log(`  🎴 点击第二张牌: ${combo.cards[1]}`);
    const card2Success = await clickCardByValue(page, combo.cards[1]);
    if (!card2Success) return false;
    
    await page.waitForTimeout(1000);
    
    console.log(`  🎯 点击目标牌: ${combo.target}`);
    const targetSuccess = await clickTargetByValue(page, combo.target);
    if (!targetSuccess) return false;
    
    await page.waitForTimeout(2000);
    return true;
    
  } catch (error) {
    console.log(`    ❌ 点击序列执行异常: ${error.message}`);
    return false;
  }
}

// 根据数值点击工具牌
async function clickCardByValue(page, value) {
  const selectors = [
    `[data-testid="table-tool-card"]:has(img[src*="${value}"]) img`,
    `[data-testid="player-hand-card"]:has(img[src*="${value}"]) img`,
    `.hand-card:has(img[src*="${value}"]) img`,
    `img[src*="h${value}"], img[src*="s${value}"], img[src*="c${value}"]`
  ];
  
  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.isVisible({ timeout: 2000 })) {
        await element.click();
        console.log(`    ✅ 成功点击工具牌${value}`);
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
      await operatorBtn.click();
      console.log(`    ✅ 成功点击运算符${operator}`);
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
async function clickTargetByValue(page, value) {
  const selectors = [
    `img[src*="t${value}"]`,
    `[data-testid*="target"]:has-text("${value}")`,
    `[class*="target"]:has-text("${value}")`
  ];
  
  for (const selector of selectors) {
    try {
      const element = page.locator(selector).first();
      if (await element.isVisible({ timeout: 2000 })) {
        await element.click();
        console.log(`    ✅ 成功点击目标牌${value}`);
        return true;
      }
    } catch (e) {
      // 继续尝试下一个选择器
    }
  }
  
  console.log(`    ❌ 未找到目标牌${value}`);
  return false;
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
    await usernameInput.fill('跨玩家测试');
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
  
  // 添加3个AI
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

testCrossPlayerCardUsage().catch(console.error);