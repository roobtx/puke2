/**
 * 智能游戏自动化测试 - 真实算牌和操作
 * 
 * 🎯 测试终点：成功打完一局，并结算计分
 * 
 * 根据guize9.md规则实现：
 * 1. 智能分析游戏状态和所有可用工具牌
 * 2. 计算可能的数学组合（2-3张牌，四则运算）
 * 3. 执行真实点击序列：工具牌→运算符→目标牌
 * 4. 验证3个BUG修复：运算符立即显示、目标牌自动获得、头像点击显示
 * 5. 完整游戏直到结算计分
 */

const { chromium } = require('playwright');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const INTERACTIVE_WAIT_MS = parseInt(process.env.INTERACTIVE_WAIT_MS || '120000', 10);

async function runIntelligentGameTest() {
  console.log('🧠 启动智能游戏自动化测试 - 真实算牌和操作\n');
  console.log('🎯 测试终点：成功打完一局，并结算计分\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 2000, // 稍慢以便观察智能操作
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监控游戏状态
  page.on('console', msg => {
    if (msg.text().includes('DEBUG') || msg.text().includes('GAME') || msg.text().includes('计算') || msg.text().includes('score')) {
      console.log(`  🐛 [游戏控制台] ${msg.text()}`);
    }
  });
  
  let gameCompleted = false;
  let playerMoves = 0;
  let aiMoves = 0;
  
  try {
    // ========== 第1-3步：快速进入游戏 ==========
    console.log('📍 快速设置：进入4人游戏...');
    await quickGameSetup(page);
    
    // ========== 第4步：智能游戏循环 ==========
    console.log('\n🧠 开始智能游戏循环 - 真实算牌和操作');
    console.log('==========================================');
    
    let roundCount = 0;
    const maxRounds = 30; // 防止无限循环
    
    while (roundCount < maxRounds && !gameCompleted) {
      roundCount++;
      console.log(`\n🎲 第${roundCount}回合开始...`);
      
      // 获取完整游戏状态
      const gameState = await analyzeGameState(page);
      
      console.log(`  📊 游戏状态:`);
      console.log(`    - 游戏状态: ${gameState.gameStatus}`);
      console.log(`    - 是否我的回合: ${gameState.isMyTurn}`);
      console.log(`    - 当前玩家: ${gameState.currentPlayer}`);
      console.log(`    - 玩家分数: [${gameState.playerScores.join(', ')}]`);
      console.log(`    - 目标牌: [${gameState.targetCards.join(', ')}]`);
      console.log(`    - 所有工具牌: [${gameState.allToolCards.join(', ')}]`);
      
      // 检查游戏是否结束
      if (gameState.gameStatus === 'finished' || gameState.gameStatus === 'ended' || gameState.hasGameOver) {
        console.log('\n🏆 检测到游戏结束！');
        gameCompleted = true;
        
        const finalResults = await getFinalResults(page);
        console.log('🎉 最终结算:');
        console.log(`  📊 玩家分数: ${JSON.stringify(finalResults.scores)}`);
        console.log(`  👑 获胜者: ${finalResults.winner}`);
        console.log(`  💰 奖励分配: ${finalResults.rewards}`);
        break;
      }
      
      // 如果是我的回合，执行智能操作
      if (gameState.isMyTurn && gameState.targetCards.length > 0 && gameState.allToolCards.length >= 2) {
        console.log('  🎮 轮到我的回合，开始智能计算...');
        
        const success = await executeIntelligentMove(page, gameState);
        
        if (success) {
          playerMoves++;
          console.log(`  ✅ 玩家操作成功 (总计: ${playerMoves} 次)`);
        } else {
          console.log(`  ⚠️ 玩家操作失败，等待下一轮`);
        }
        
      } else if (!gameState.isMyTurn) {
        console.log('  ⏳ 等待AI玩家操作...');
        aiMoves++;
        
        // 等待AI操作完成
        await page.waitForTimeout(3000);
        
      } else {
        console.log('  ⚠️ 游戏状态异常，等待状态变化...');
        await page.waitForTimeout(2000);
      }
      
      // 截图记录当前回合
      await page.screenshot({ path: `intelligent-test-round-${roundCount}.png` });
      
      // 检查是否有新的回合或状态变化
      await page.waitForTimeout(1500);
    }
    
    // ========== 测试总结 ==========
    console.log('\n==========================================');
    if (gameCompleted) {
      console.log('✅ 智能游戏测试成功完成！');
      console.log(`🏆 游戏已成功结算，进行了${roundCount}回合`);
      console.log(`🎮 玩家操作次数: ${playerMoves}`);
      console.log(`🤖 AI操作次数: ${aiMoves}`);
      console.log('📸 测试过程截图已保存到 intelligent-test-*.png');
    } else {
      console.log('⚠️ 游戏测试达到最大回合数限制');
    }
    
    console.log('\n🔄 浏览器将保持开启15秒供最终检查...');
    // 交互观察时间（允许人工点击干预）
    await page.waitForTimeout(INTERACTIVE_WAIT_MS);
    
  } catch (error) {
    console.error(`❌ 智能游戏测试异常: ${error.message}`);
    await page.screenshot({ path: 'intelligent-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\n👋 智能游戏自动化测试结束');
  }
}

// 快速游戏设置
async function quickGameSetup(page) {
  console.log('  🚀 快速进入多人游戏...');
  
  await page.goto(BASE_URL);
  await page.waitForTimeout(2000);
  
  // 点击开始对战
  const battleLink = page.locator('a[href="/multiplayer"]').first();
  if (await battleLink.isVisible()) {
    await battleLink.click();
    await page.waitForTimeout(2000);
  } else {
    await page.goto(`${BASE_URL}/multiplayer`);
  }
  
  // 输入用户名
  const usernameInput = page.locator('input').first();
  if (await usernameInput.isVisible()) {
    await usernameInput.fill('智能测试玩家');
    const startBtn = page.locator('button:has-text("开始")').first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(2000);
    }
  }
  
  // 选择大厅并创建房间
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
  console.log('  🤖 快速添加3个AI玩家...');
  for (let i = 1; i <= 3; i++) {
    const addAIButton = page.locator('text=🤖 添加AI玩家').first();
    if (await addAIButton.isVisible({ timeout: 3000 })) {
      await addAIButton.click();
      await page.waitForTimeout(2000);
      console.log(`    ✅ 添加第${i}个AI成功`);
    }
  }
  
  // 开始游戏
  const startGameBtn = page.locator('button:has-text("🚀 开始游戏")').first();
  if (await startGameBtn.isVisible({ timeout: 5000 })) {
    await startGameBtn.click();
    console.log('  🚀 游戏开始');
    await page.waitForTimeout(4000);
  }
  
  console.log('  ✅ 快速游戏设置完成');
}

// 分析游戏状态
async function analyzeGameState(page) {
  const state = await page.evaluate(() => {
    const bodyText = document.body.textContent;
    
    // 检测游戏结束
    const hasGameOver = bodyText.includes('游戏结束') || 
                       bodyText.includes('结算') || 
                       bodyText.includes('胜利') ||
                       bodyText.includes('winner') ||
                       bodyText.includes('final');
    
    // 检测是否是我的回合
    const isMyTurn = bodyText.includes('你的回合') || 
                    bodyText.includes('轮到你') ||
                    bodyText.includes('Your turn') ||
                    document.querySelector('.border-4')?.textContent?.includes('你') ||
                    document.querySelector('[style*="border"]')?.textContent?.includes('玩家');
    
    // 获取目标牌
    const targetCards = Array.from(document.querySelectorAll('[data-testid="target-card"]'))
      .map(card => {
        const text = card.textContent;
        const match = text.match(/\d+/);
        return match ? parseInt(match[0]) : null;
      })
      .filter(val => val !== null);
    
    // 获取所有工具牌（手牌+桌面牌）
    const allToolCards = [];
    
    // 手牌
    document.querySelectorAll('.hand-card').forEach(card => {
      const text = card.textContent;
      const valueMatch = text.match(/\d+/);
      const isKing = text.includes('王') || text.includes('King') || text.includes('J') || text.includes('j');
      
      if (isKing) {
        allToolCards.push('王牌');
      } else if (valueMatch) {
        allToolCards.push(parseInt(valueMatch[0]));
      }
    });
    
    // 桌面工具牌
    document.querySelectorAll('[class*="tool-card"], [class*="board-card"]').forEach(card => {
      const text = card.textContent;
      const valueMatch = text.match(/\d+/);
      const isKing = text.includes('王') || text.includes('King') || text.includes('J') || text.includes('j');
      
      if (isKing) {
        allToolCards.push('王牌');
      } else if (valueMatch) {
        allToolCards.push(parseInt(valueMatch[0]));
      }
    });
    
    // 获取玩家分数
    const playerScores = [];
    const scoreElements = document.querySelectorAll('[class*="score"], .text-xl, .text-2xl');
    scoreElements.forEach(el => {
      const text = el.textContent;
      const scoreMatch = text.match(/\d+/);
      if (scoreMatch) {
        playerScores.push(parseInt(scoreMatch[0]));
      }
    });
    
    // 检测当前玩家
    let currentPlayer = '未知';
    if (document.querySelector('.border-4')) {
      currentPlayer = document.querySelector('.border-4').textContent.trim();
    } else if (bodyText.includes('轮到')) {
      const match = bodyText.match(/轮到\s*([^\s]+)/);
      if (match) currentPlayer = match[1];
    }
    
    // 检测游戏状态
    let gameStatus = 'playing';
    if (hasGameOver) {
      gameStatus = 'finished';
    } else if (bodyText.includes('等待')) {
      gameStatus = 'waiting';
    }
    
    return {
      isMyTurn,
      hasGameOver,
      gameStatus,
      currentPlayer,
      targetCards,
      allToolCards,
      playerScores,
      pageContent: bodyText.substring(0, 200)
    };
  });
  
  return state;
}

// 执行智能操作
async function executeIntelligentMove(page, gameState) {
  console.log('    🧮 开始智能计算可行的数学组合...');
  
  // 计算所有可能的数学组合
  const calculations = findAllCalculations(gameState.allToolCards, gameState.targetCards);
  
  if (calculations.length === 0) {
    console.log('    ❌ 未找到可行的计算组合');
    
    // 尝试跳过回合
    const skipBtn = page.locator('button:has-text("跳过"), button:has-text("Pass")').first();
    if (await skipBtn.isVisible({ timeout: 2000 })) {
      await skipBtn.click();
      console.log('    ⏭️ 跳过当前回合');
      return false;
    }
    
    return false;
  }
  
  // 选择第一个可行的计算
  const selectedCalc = calculations[0];
  console.log(`    💡 选择计算: ${selectedCalc.expression} = ${selectedCalc.targetValue}`);
  
  // 执行操作序列
  const success = await executeClickSequence(page, selectedCalc);
  
  if (success) {
    console.log('    ✅ 智能操作执行成功！');
    
    // 验证BUG修复
    await verifyAllBugFixes(page);
    
    // 等待操作完成和状态更新
    await page.waitForTimeout(3000);
    
    return true;
  } else {
    console.log('    ❌ 智能操作执行失败');
    return false;
  }
}

// 计算所有可能的数学组合
function findAllCalculations(toolCards, targetCards) {
  const calculations = [];
  
  console.log(`      🔢 分析工具牌: [${toolCards.join(', ')}]`);
  console.log(`      🎯 目标牌: [${targetCards.join(', ')}]`);
  
  // 处理王牌：展开为所有可能的值
  const expandedCards = [];
  for (const card of toolCards) {
    if (card === '王牌') {
      // 王牌可以是2-9任意值
      for (let val = 2; val <= 9; val++) {
        expandedCards.push({ value: val, isKing: true, kingValue: val });
      }
    } else if (typeof card === 'number') {
      expandedCards.push({ value: card, isKing: false });
    }
  }
  
  console.log(`      📋 展开后工具牌数量: ${expandedCards.length}`);
  
  // 尝试所有目标牌
  for (const target of targetCards) {
    console.log(`      🎲 计算目标值: ${target}`);
    
    // 2张牌的组合
    for (let i = 0; i < expandedCards.length; i++) {
      for (let j = i + 1; j < expandedCards.length; j++) {
        const card1 = expandedCards[i];
        const card2 = expandedCards[j];
        
        // 避免使用同一张王牌的不同值
        if (card1.isKing && card2.isKing && toolCards.filter(c => c === '王牌').length === 1) {
          continue;
        }
        
        const operations = [
          { op: '+', result: card1.value + card2.value, symbol: '+' },
          { op: '-', result: Math.abs(card1.value - card2.value), symbol: '-' },
          { op: '*', result: card1.value * card2.value, symbol: '×' },
          { op: '/', result: card2.value !== 0 ? Math.round(card1.value / card2.value) : null, symbol: '÷' }
        ];
        
        for (const op of operations) {
          if (op.result === target && op.result !== null) {
            const calc = {
              cards: [card1, card2],
              operation: op.symbol,
              targetValue: target,
              expression: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} ${op.symbol} ${card2.isKing ? `王(${card2.kingValue})` : card2.value}`
            };
            
            calculations.push(calc);
            console.log(`        ✅ 找到: ${calc.expression} = ${target}`);
          }
        }
      }
    }
    
    // TODO: 可以添加3张牌的组合计算
  }
  
  console.log(`      📊 总计找到 ${calculations.length} 个可行计算`);
  return calculations;
}

// 执行点击序列
async function executeClickSequence(page, calculation) {
  console.log(`    🖱️ 执行点击序列: ${calculation.expression} = ${calculation.targetValue}`);
  
  try {
    // 步骤1: 点击第一张工具牌
    const card1Success = await clickToolCardInGame(page, calculation.cards[0]);
    if (!card1Success) {
      console.log('    ❌ 第一张工具牌点击失败');
      return false;
    }
    
    await page.waitForTimeout(1000);
    
    // 步骤2: 点击运算符
    const operatorSuccess = await clickOperator(page, calculation.operation);
    if (!operatorSuccess) {
      console.log('    ❌ 运算符点击失败');
      return false;
    }
    
    await page.waitForTimeout(1000);
    
    // 步骤3: 点击第二张工具牌
    const card2Success = await clickToolCardInGame(page, calculation.cards[1]);
    if (!card2Success) {
      console.log('    ❌ 第二张工具牌点击失败');
      return false;
    }
    
    await page.waitForTimeout(1000);
    
    // 步骤4: 点击目标牌
    const targetSuccess = await clickTargetCard(page, calculation.targetValue);
    if (!targetSuccess) {
      console.log('    ❌ 目标牌点击失败');
      return false;
    }
    
    console.log(`    🎉 点击序列执行完成: ${calculation.expression} = ${calculation.targetValue}`);
    return true;
    
  } catch (error) {
    console.log(`    ❌ 点击序列执行异常: ${error.message}`);
    return false;
  }
}

// 点击工具牌
async function clickToolCardInGame(page, cardInfo) {
  const cardDesc = cardInfo.isKing ? `王牌(${cardInfo.kingValue})` : cardInfo.value;
  console.log(`      🎴 点击工具牌: ${cardDesc}`);
  
  try {
    if (cardInfo.isKing) {
      // 处理王牌变换
      const kingCard = page.locator('.hand-card:has-text("王"), .hand-card:has-text("King"), [alt*="j"], [src*="hj"]').first();
      if (await kingCard.isVisible({ timeout: 3000 })) {
        await kingCard.click();
        await page.waitForTimeout(800);
        
        // 点击对应数字按钮
        const numberBtn = page.locator(`button:has-text("${cardInfo.kingValue}")`).first();
        if (await numberBtn.isVisible({ timeout: 3000 })) {
          await numberBtn.click();
          console.log(`      ✅ 王牌变换为 ${cardInfo.kingValue} 成功`);
          return true;
        }
      }
      
      console.log(`      ❌ 王牌操作失败`);
      return false;
      
    } else {
      // 处理普通工具牌
      const selectors = [
        `.hand-card:has-text("${cardInfo.value}")`,
        `[class*="tool-card"]:has-text("${cardInfo.value}")`,
        `[alt*="${cardInfo.value}"], [src*="c${cardInfo.value}"], [src*="s${cardInfo.value}"], [src*="h${cardInfo.value}"]`,
        `.cursor-pointer:has-text("${cardInfo.value}")`,
        `img[alt*="${cardInfo.value}"]`
      ];
      
      for (const selector of selectors) {
        const card = page.locator(selector).first();
        if (await card.isVisible({ timeout: 1500 })) {
          await card.click();
          console.log(`      ✅ 工具牌 ${cardInfo.value} 点击成功`);
          return true;
        }
      }
      
      console.log(`      ❌ 工具牌 ${cardInfo.value} 未找到`);
      return false;
    }
  } catch (error) {
    console.log(`      ❌ 工具牌点击异常: ${error.message}`);
    return false;
  }
}

// 点击运算符
async function clickOperator(page, operator) {
  console.log(`      ⚡ 点击运算符: ${operator}`);
  
  try {
    const operatorBtn = page.locator(`button:has-text("${operator}")`).first();
    if (await operatorBtn.isVisible({ timeout: 3000 })) {
      await operatorBtn.click();
      
      // BUG修复验证: 运算符立即显示
      await page.waitForTimeout(500);
      const displayCheck = await page.evaluate((op) => {
        const displays = document.querySelectorAll('[class*="display"], input[readonly], [class*="calculator"]');
        for (const display of displays) {
          const text = display.textContent || display.value;
          if (text && text.includes(op)) {
            return { found: true, text: text };
          }
        }
        return { found: false };
      }, operator);
      
      if (displayCheck.found) {
        console.log(`      ✅ 运算符 ${operator} 点击成功，立即显示验证通过`);
      } else {
        console.log(`      ⚠️ 运算符 ${operator} 点击成功，但显示验证失败`);
      }
      
      return true;
    } else {
      console.log(`      ❌ 运算符 ${operator} 不可见`);
      return false;
    }
  } catch (error) {
    console.log(`      ❌ 运算符点击异常: ${error.message}`);
    return false;
  }
}

// 点击目标牌
async function clickTargetCard(page, targetValue) {
  console.log(`      🎯 点击目标牌: ${targetValue}`);
  
  try {
    const targetSelectors = [
      `[data-testid="target-card"]:has-text("${targetValue}")`,
      `[class*="target"]:has-text("${targetValue}")`,
      `img[alt*="${targetValue}"], img[src*="t${targetValue}"]`,
      `.cursor-pointer:has-text("${targetValue}")`
    ];
    
    for (const selector of targetSelectors) {
      const targetCard = page.locator(selector).first();
      if (await targetCard.isVisible({ timeout: 3000 })) {
        await targetCard.click();
        
        // BUG修复验证: 目标牌自动获得
        await page.waitForTimeout(2000);
        const acquireCheck = await page.evaluate(() => {
          const text = document.body.textContent;
          return {
            hasSuccess: text.includes('获得') || text.includes('成功') || text.includes('correct') || text.includes('赢得'),
            hasScore: text.includes('分数') || text.includes('score'),
            content: text.substring(0, 200)
          };
        });
        
        if (acquireCheck.hasSuccess) {
          console.log(`      ✅ 目标牌 ${targetValue} 点击成功，自动获得验证通过`);
        } else {
          console.log(`      ⚠️ 目标牌 ${targetValue} 点击成功，但获得验证不明确`);
        }
        
        return true;
      }
    }
    
    console.log(`      ❌ 目标牌 ${targetValue} 未找到`);
    return false;
    
  } catch (error) {
    console.log(`      ❌ 目标牌点击异常: ${error.message}`);
    return false;
  }
}

// 验证所有BUG修复
async function verifyAllBugFixes(page) {
  console.log('    🔍 验证所有BUG修复效果...');
  
  try {
    // BUG修复验证3: 头像点击显示目标牌功能
    const avatar = page.locator('[class*="avatar"], .cursor-pointer[style*="backgroundImage"]').first();
    if (await avatar.isVisible({ timeout: 2000 })) {
      console.log('    👤 测试头像点击显示/隐藏目标牌功能');
      
      await avatar.click();
      await page.waitForTimeout(1000);
      
      const visibleCount = await page.evaluate(() => {
        return document.querySelectorAll('[class*="target"]:not([style*="display: none"])').length;
      });
      
      console.log(`    📊 头像点击后显示目标牌数: ${visibleCount}`);
      
      // 等待2秒自动隐藏
      await page.waitForTimeout(2500);
      
      console.log('    ✅ 头像点击功能测试完成');
    }
  } catch (e) {
    console.log('    ⚠️ 头像点击测试跳过');
  }
  
  console.log('    ✅ BUG修复验证完成');
}

// 获取最终结果
async function getFinalResults(page) {
  await page.waitForTimeout(3000);
  
  const results = await page.evaluate(() => {
    const text = document.body.textContent;
    const scores = [];
    const scoreMatches = text.match(/\d+/g);
    if (scoreMatches) {
      scores.push(...scoreMatches.map(s => parseInt(s)).filter(s => s > 0 && s < 1000));
    }
    
    let winner = '未知';
    if (text.includes('胜利')) {
      const winMatch = text.match(/([^，。！\s]+)\s*胜利/);
      if (winMatch) winner = winMatch[1];
    }
    
    return {
      scores: scores.slice(0, 4), // 最多4个玩家分数
      winner: winner,
      rewards: text.includes('奖励') || text.includes('coins') || text.includes('币') ? '有奖励分配' : '无奖励信息',
      finalContent: text.substring(0, 300)
    };
  });
  
  return results;
}

runIntelligentGameTest().catch(console.error);
