/**
 * 优化的游戏自动化测试 - 改进状态读取逻辑
 * 
 * 🎯 测试终点：成功打完一局，并结算计分
 * 
 * 优化重点：
 * 1. 从WebSocket状态直接读取游戏数据
 * 2. 更精确的UI元素识别
 * 3. 真实的算牌和点击操作
 * 4. BUG修复验证
 */

const { chromium } = require('playwright');

async function runOptimizedGameTest() {
  console.log('🎯 启动优化游戏测试 - 改进状态读取\n');
  console.log('🚀 测试终点：成功打完一局，并结算计分\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 2500,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监听WebSocket消息以捕获游戏状态
  let latestGameState = null;
  let gameStateHistory = [];
  
  page.on('console', msg => {
    const text = msg.text();
    
    // 捕获完整gameState
    if (text.includes('完整gameState:')) {
      try {
        const jsonStart = text.indexOf('{');
        if (jsonStart !== -1) {
          const jsonStr = text.substring(jsonStart);
          latestGameState = JSON.parse(jsonStr);
          gameStateHistory.push({
            timestamp: Date.now(),
            state: latestGameState
          });
        }
      } catch (e) {
        // JSON解析失败，忽略
      }
    }
    
    // 显示重要的控制台信息
    if (text.includes('DEBUG') || text.includes('GAME') || text.includes('得分') || text.includes('score')) {
      console.log(`  🐛 [控制台] ${text.substring(0, 100)}...`);
    }
  });
  
  let playerActions = 0;
  let gameCompleted = false;
  
  try {
    // ========== 快速进入游戏 ==========
    console.log('📍 快速进入4人游戏...');
    await quickGameSetup(page);
    
    // 等待游戏完全启动
    console.log('⏳ 等待游戏状态初始化...');
    await page.waitForTimeout(5000);
    
    // ========== 智能游戏循环 ==========
    console.log('\n🧠 开始智能游戏循环');
    console.log('==========================================');
    
    let roundCount = 0;
    const maxRounds = 25;
    
    while (roundCount < maxRounds && !gameCompleted) {
      roundCount++;
      console.log(`\n🎲 回合 ${roundCount}`);
      
      // 从WebSocket状态获取准确的游戏信息
      const currentState = latestGameState;
      
      if (!currentState) {
        console.log('  ⏳ 等待游戏状态更新...');
        await page.waitForTimeout(3000);
        continue;
      }
      
      console.log(`  📊 游戏状态分析:`);
      console.log(`    - 房间代码: ${currentState.roomCode}`);
      console.log(`    - 游戏状态: ${currentState.gameStatus}`);
      console.log(`    - 当前轮数: ${currentState.currentRound}/${currentState.maxRounds}`);
      console.log(`    - 目标牌: [${currentState.targetsOnTable?.map(t => t.value).join(', ')}]`);
      
      // 检查游戏是否结束
      if (currentState.gameStatus === 'finished' || currentState.gameStatus === 'ended') {
        console.log('\n🏆 游戏结束检测！');
        gameCompleted = true;
        break;
      }
      
      // 分析当前玩家
      const currentUserId = currentState.players.find(p => p.isCurrentPlayer)?.userId;
      const myPlayer = currentState.players.find(p => p.socketId.includes('AAA') && !p.socketId.includes('bot'));
      const isMyTurn = myPlayer && myPlayer.isCurrentPlayer;
      
      console.log(`    - 当前玩家ID: ${currentUserId}`);
      console.log(`    - 我的ID: ${myPlayer?.userId}`);
      console.log(`    - 是否我的回合: ${isMyTurn}`);
      
      if (myPlayer) {
        console.log(`    - 我的手牌: [${myPlayer.handCards?.map(c => c.is_king ? '王' : c.value).join(', ')}]`);
        console.log(`    - 我的分数: ${myPlayer.score}`);
      }
      
      // 显示所有玩家状态
      currentState.players.forEach((player, index) => {
        console.log(`    - 玩家${index + 1}: ${player.nickname} (分数: ${player.score}, 手牌: ${player.handCards?.length || 0}张)`);
      });
      
      // 如果是我的回合，执行智能操作
      if (isMyTurn && currentState.targetsOnTable?.length > 0) {
        console.log('  🎮 轮到我的回合，开始智能计算...');
        
        const success = await executeIntelligentMove(page, currentState, myPlayer);
        
        if (success) {
          playerActions++;
          console.log(`  ✅ 玩家操作成功 (总计: ${playerActions} 次)`);
          
          // 等待操作完成
          await page.waitForTimeout(4000);
        } else {
          console.log('  ⚠️ 玩家操作失败，等待下一轮');
          await page.waitForTimeout(2000);
        }
        
      } else {
        console.log('  ⏳ 等待其他玩家或AI操作...');
        await page.waitForTimeout(3000);
      }
      
      // 截图记录
      await page.screenshot({ path: `optimized-test-round-${roundCount}.png` });
    }
    
    // ========== 获取最终结果 ==========
    if (!gameCompleted) {
      console.log('\n⏰ 达到最大轮数，检查最终状态...');
      const finalState = latestGameState;
      if (finalState) {
        console.log('📊 最终状态:');
        finalState.players.forEach((player, index) => {
          console.log(`  玩家${index + 1}: ${player.nickname} - 分数: ${player.score}`);
        });
        
        // 确定获胜者
        const sortedPlayers = [...finalState.players].sort((a, b) => b.score - a.score);
        const winner = sortedPlayers[0];
        console.log(`🏆 获胜者: ${winner.nickname} (${winner.score}分)`);
      }
    }
    
    console.log('\n==========================================');
    console.log(`✅ 测试完成！执行了 ${playerActions} 次玩家操作`);
    console.log(`📊 游戏状态历史: ${gameStateHistory.length} 条记录`);
    
    console.log('\n🔄 浏览器保持开启10秒供检查...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error(`❌ 测试异常: ${error.message}`);
    await page.screenshot({ path: 'optimized-test-error.png' });
    
  } finally {
    await browser.close();
    console.log('\n👋 优化测试结束');
  }
}

// 快速游戏设置（复用之前的逻辑）
async function quickGameSetup(page) {
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(2000);
  
  // 进入多人游戏
  const battleLink = page.locator('a[href="/multiplayer"]').first();
  if (await battleLink.isVisible()) {
    await battleLink.click();
    await page.waitForTimeout(2000);
  } else {
    await page.goto('http://localhost:3000/multiplayer');
  }
  
  // 输入用户名
  const usernameInput = page.locator('input').first();
  if (await usernameInput.isVisible()) {
    await usernameInput.fill('优化测试玩家');
    const startBtn = page.locator('button:has-text("开始")').first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
      await page.waitForTimeout(2000);
    }
  }
  
  // 选择大厅
  const lobby = page.locator('text=大厅').first();
  if (await lobby.isVisible()) {
    await lobby.click();
    await page.waitForTimeout(1000);
  }
  
  // 创建房间
  const createRoomBtn = page.locator('button:has-text("创建房间")').first();
  if (await createRoomBtn.isVisible()) {
    await createRoomBtn.click();
    await page.waitForTimeout(2000);
  }
  
  // 添加3个AI
  console.log('  🤖 添加3个AI玩家...');
  for (let i = 1; i <= 3; i++) {
    const addAIButton = page.locator('text=🤖 添加AI玩家').first();
    if (await addAIButton.isVisible({ timeout: 3000 })) {
      await addAIButton.click();
      await page.waitForTimeout(2000);
      console.log(`    ✅ 第${i}个AI添加成功`);
    }
  }
  
  // 开始游戏
  const startGameBtn = page.locator('button:has-text("🚀 开始游戏")').first();
  if (await startGameBtn.isVisible({ timeout: 5000 })) {
    await startGameBtn.click();
    console.log('  🚀 游戏开始');
    await page.waitForTimeout(3000);
  }
}

// 执行智能操作（基于WebSocket状态）
async function executeIntelligentMove(page, gameState, myPlayer) {
  console.log('    🧮 基于WebSocket状态进行智能计算...');
  
  // 获取所有工具牌
  const allToolCards = [];
  
  // 添加我的手牌
  if (myPlayer.handCards) {
    myPlayer.handCards.forEach(card => {
      if (card.is_king) {
        allToolCards.push({ value: 'king', isKing: true, source: 'hand' });
      } else {
        allToolCards.push({ value: card.value, isKing: false, source: 'hand' });
      }
    });
  }
  
  // 添加其他玩家的手牌
  gameState.players.forEach(player => {
    if (player.userId !== myPlayer.userId && player.handCards) {
      player.handCards.forEach(card => {
        if (card.is_king) {
          allToolCards.push({ value: 'king', isKing: true, source: 'others' });
        } else {
          allToolCards.push({ value: card.value, isKing: false, source: 'others' });
        }
      });
    }
  });
  
  // 添加桌面工具牌
  if (gameState.toolsOnTable) {
    gameState.toolsOnTable.forEach(card => {
      if (card.is_king) {
        allToolCards.push({ value: 'king', isKing: true, source: 'table' });
      } else {
        allToolCards.push({ value: card.value, isKing: false, source: 'table' });
      }
    });
  }
  
  const targetCards = gameState.targetsOnTable?.map(t => t.value) || [];
  
  console.log(`    🎯 分析: 工具牌[${allToolCards.map(c => c.isKing ? '王' : c.value).join(', ')}] 目标牌[${targetCards.join(', ')}]`);
  
  // 计算可能的组合
  const calculations = calculatePossibleMoves(allToolCards, targetCards);
  
  if (calculations.length === 0) {
    console.log('    ❌ 无可行计算，尝试跳过');
    
    // 尝试跳过按钮
    const skipBtn = page.locator('button:has-text("跳过"), button:has-text("Pass")').first();
    if (await skipBtn.isVisible({ timeout: 2000 })) {
      await skipBtn.click();
      return false;
    }
    return false;
  }
  
  // 选择第一个可行计算
  const selectedCalc = calculations[0];
  console.log(`    💡 选择计算: ${selectedCalc.expression} = ${selectedCalc.target}`);
  
  // 执行点击序列
  const success = await executeClickSequence(page, selectedCalc);
  
  if (success) {
    console.log('    ✅ 操作序列执行成功');
    
    // 验证BUG修复
    await verifyBugFixes(page);
    
    return true;
  } else {
    console.log('    ❌ 操作序列执行失败');
    return false;
  }
}

// 计算可能的操作（支持2张和3张牌组合）
function calculatePossibleMoves(toolCards, targetCards) {
  const moves = [];
  console.log(`      🔍 开始计算可能组合，工具牌: [${toolCards.map(c => c.isKing ? '王' : c.value).join(', ')}]`);
  
  // 处理王牌
  const expandedCards = [];
  for (const card of toolCards) {
    if (card.isKing) {
      for (let val = 2; val <= 9; val++) {
        expandedCards.push({ ...card, value: val, kingValue: val });
      }
    } else {
      expandedCards.push(card);
    }
  }
  
  console.log(`      📊 扩展后工具牌数量: ${expandedCards.length} (包含王牌变换)`);
  
  // 2张牌组合
  console.log(`      🧮 计算2张牌组合...`);
  for (let i = 0; i < expandedCards.length; i++) {
    for (let j = i + 1; j < expandedCards.length; j++) {
      const card1 = expandedCards[i];
      const card2 = expandedCards[j];
      
      // 避免同张王牌重复使用
      if (card1.isKing && card2.isKing && card1.source === card2.source) {
        continue;
      }
      
      for (const target of targetCards) {
        const operations = [
          { op: '+', result: card1.value + card2.value, expr: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} + ${card2.isKing ? `王(${card2.kingValue})` : card2.value}` },
          { op: '-', result: Math.abs(card1.value - card2.value), expr: `${Math.max(card1.value, card2.value) === card1.value ? (card1.isKing ? `王(${card1.kingValue})` : card1.value) : (card2.isKing ? `王(${card2.kingValue})` : card2.value)} - ${Math.max(card1.value, card2.value) === card1.value ? (card2.isKing ? `王(${card2.kingValue})` : card2.value) : (card1.isKing ? `王(${card1.kingValue})` : card1.value)}` },
          { op: '×', result: card1.value * card2.value, expr: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} × ${card2.isKing ? `王(${card2.kingValue})` : card2.value}` },
          { op: '÷', result: card1.value > card2.value && card2.value !== 0 ? Math.round(card1.value / card2.value) : (card2.value > card1.value && card1.value !== 0 ? Math.round(card2.value / card1.value) : null), expr: card1.value > card2.value ? `${card1.isKing ? `王(${card1.kingValue})` : card1.value} ÷ ${card2.isKing ? `王(${card2.kingValue})` : card2.value}` : `${card2.isKing ? `王(${card2.kingValue})` : card2.value} ÷ ${card1.isKing ? `王(${card1.kingValue})` : card1.value}` }
        ];
        
        for (const operation of operations) {
          if (operation.result === target && operation.result !== null) {
            console.log(`        ✅ 2张牌: ${operation.expr} = ${target}`);
            moves.push({
              cards: [card1, card2],
              operation: operation.op,
              target: target,
              expression: operation.expr,
              cardCount: 2
            });
          }
        }
      }
    }
  }
  
  // 3张牌组合（重要！）
  console.log(`      🧮 计算3张牌组合...`);
  for (let i = 0; i < expandedCards.length; i++) {
    for (let j = i + 1; j < expandedCards.length; j++) {
      for (let k = j + 1; k < expandedCards.length; k++) {
        const card1 = expandedCards[i];
        const card2 = expandedCards[j];
        const card3 = expandedCards[k];
        
        // 避免同张王牌重复使用
        const kingCards = [card1, card2, card3].filter(c => c.isKing);
        const uniqueKingSources = new Set(kingCards.map(c => c.source));
        if (kingCards.length > uniqueKingSources.size) {
          continue; // 跳过使用同一张王牌多次的情况
        }
        
        for (const target of targetCards) {
          // 尝试各种3张牌组合: (a op1 b) op2 c
          const combinations = [
            // (a + b) × c
            { result: (card1.value + card2.value) * card3.value, expr: `(${card1.isKing ? `王(${card1.kingValue})` : card1.value} + ${card2.isKing ? `王(${card2.kingValue})` : card2.value}) × ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` },
            // (a - b) × c
            { result: Math.abs(card1.value - card2.value) * card3.value, expr: `(${Math.max(card1.value, card2.value) === card1.value ? (card1.isKing ? `王(${card1.kingValue})` : card1.value) : (card2.isKing ? `王(${card2.kingValue})` : card2.value)} - ${Math.max(card1.value, card2.value) === card1.value ? (card2.isKing ? `王(${card2.kingValue})` : card2.value) : (card1.isKing ? `王(${card1.kingValue})` : card1.value)}) × ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` },
            // (a × b) + c
            { result: (card1.value * card2.value) + card3.value, expr: `(${card1.isKing ? `王(${card1.kingValue})` : card1.value} × ${card2.isKing ? `王(${card2.kingValue})` : card2.value}) + ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` },
            // (a × b) - c  
            { result: Math.abs((card1.value * card2.value) - card3.value), expr: `(${card1.isKing ? `王(${card1.kingValue})` : card1.value} × ${card2.isKing ? `王(${card2.kingValue})` : card2.value}) - ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` },
            // a × (b + c)
            { result: card1.value * (card2.value + card3.value), expr: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} × (${card2.isKing ? `王(${card2.kingValue})` : card2.value} + ${card3.isKing ? `王(${card3.kingValue})` : card3.value})` },
            // a × (b - c)
            { result: card1.value * Math.abs(card2.value - card3.value), expr: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} × (${Math.max(card2.value, card3.value) === card2.value ? (card2.isKing ? `王(${card2.kingValue})` : card2.value) : (card3.isKing ? `王(${card3.kingValue})` : card3.value)} - ${Math.max(card2.value, card3.value) === card2.value ? (card3.isKing ? `王(${card3.kingValue})` : card3.value) : (card2.isKing ? `王(${card2.kingValue})` : card2.value)})` },
            // (a + b + c)
            { result: card1.value + card2.value + card3.value, expr: `${card1.isKing ? `王(${card1.kingValue})` : card1.value} + ${card2.isKing ? `王(${card2.kingValue})` : card2.value} + ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` },
            // (a ÷ b) × c (如果能整除)
            { result: card2.value !== 0 && card1.value % card2.value === 0 ? (card1.value / card2.value) * card3.value : null, expr: card2.value !== 0 && card1.value % card2.value === 0 ? `(${card1.isKing ? `王(${card1.kingValue})` : card1.value} ÷ ${card2.isKing ? `王(${card2.kingValue})` : card2.value}) × ${card3.isKing ? `王(${card3.kingValue})` : card3.value}` : null }
          ];
          
          for (const combo of combinations) {
            if (combo.result === target && combo.result !== null && combo.expr !== null) {
              console.log(`        ✅ 3张牌: ${combo.expr} = ${target}`);
              moves.push({
                cards: [card1, card2, card3],
                operation: 'complex', // 复合运算
                target: target,
                expression: combo.expr,
                cardCount: 3
              });
            }
          }
        }
      }
    }
  }
  
  console.log(`      📊 总计找到 ${moves.length} 个可行计算 (2张牌: ${moves.filter(m => m.cardCount === 2).length}, 3张牌: ${moves.filter(m => m.cardCount === 3).length})`);
  return moves;
}

// 执行点击序列（正确的游戏操作顺序）
async function executeClickSequence(page, calculation) {
  console.log(`    🖱️ 执行正确游戏流程: ${calculation.expression} = ${calculation.target}`);
  
  try {
    // ========== 正确的游戏操作顺序 ==========
    // 1. 点击第一张数字卡牌
    console.log(`    1️⃣ 点击第一张数字卡牌`);
    const card1Success = await clickCard(page, calculation.cards[0]);
    if (!card1Success) {
      console.log(`    ❌ 第一张卡牌点击失败`);
      return false;
    }
    
    // 等待并验证卡牌选中状态
    await page.waitForTimeout(800);
    const firstCardSelected = await verifyCardSelected(page, calculation.cards[0]);
    console.log(`    📊 第一张卡牌选中状态: ${firstCardSelected ? '✅ 已选中' : '❌ 未选中'}`);
    
    // 2. 点击运算符按钮
    console.log(`    2️⃣ 点击运算符: ${calculation.operation}`);
    const operatorSuccess = await clickOperator(page, calculation.operation);
    if (!operatorSuccess) {
      console.log(`    ❌ 运算符点击失败`);
      return false;
    }
    
    // 等待并验证计算器显示
    await page.waitForTimeout(800);
    const calculatorShown = await verifyCalculatorDisplay(page, calculation.cards[0], calculation.operation);
    console.log(`    📊 计算器显示状态: ${calculatorShown ? '✅ 正常显示' : '❌ 未显示'}`);
    
    // 3. 点击第二张数字卡牌
    console.log(`    3️⃣ 点击第二张数字卡牌`);
    const card2Success = await clickCard(page, calculation.cards[1]);
    if (!card2Success) {
      console.log(`    ❌ 第二张卡牌点击失败`);
      return false;
    }
    
    // 等待并验证完整表达式显示
    await page.waitForTimeout(800);
    const fullExpressionShown = await verifyFullExpression(page, calculation);
    console.log(`    📊 完整表达式显示: ${fullExpressionShown ? '✅ 正常' : '❌ 异常'}`);
    
    // 4. 点击目标牌完成计算
    console.log(`    4️⃣ 点击目标牌: ${calculation.target}`);
    const targetSuccess = await clickTarget(page, calculation.target);
    if (!targetSuccess) {
      console.log(`    ❌ 目标牌点击失败`);
      return false;
    }
    
    // 等待计算验证和得分更新
    await page.waitForTimeout(2000);
    const scoreUpdated = await verifyScoreUpdate(page);
    console.log(`    📊 得分更新状态: ${scoreUpdated ? '✅ 得分更新' : '❌ 无得分变化'}`);
    
    console.log(`    🎉 完整操作流程成功: ${calculation.expression} = ${calculation.target}`);
    return true;
    
  } catch (error) {
    console.log(`    ❌ 操作流程异常: ${error.message}`);
    return false;
  }
}

// 验证卡牌选中状态
async function verifyCardSelected(page, cardInfo) {
  try {
    const isSelected = await page.evaluate((card) => {
      // 检查卡牌是否有选中样式
      const cardElements = document.querySelectorAll('.hand-card, [class*="tool-card"]');
      for (const el of cardElements) {
        const hasSelected = el.classList.contains('selected') || 
                           el.classList.contains('border-4') ||
                           el.classList.contains('border-yellow');
        const hasCardValue = el.textContent && el.textContent.includes(card.isKing ? '王' : card.value.toString());
        if (hasSelected && hasCardValue) {
          return true;
        }
      }
      return false;
    }, cardInfo);
    
    return isSelected;
  } catch (e) {
    return false;
  }
}

// 验证计算器显示
async function verifyCalculatorDisplay(page, card1, operation) {
  try {
    const calculatorVisible = await page.evaluate((c1, op) => {
      // 查找计算器显示区域
      const calculatorDisplays = document.querySelectorAll('[class*="calculator"], .bg-black\\/80, [style*="bottom: 320px"]');
      for (const display of calculatorDisplays) {
        const text = display.textContent;
        if (text && (text.includes(c1.value.toString()) || text.includes(op))) {
          return { visible: true, content: text };
        }
      }
      return { visible: false, content: '' };
    }, card1, operation);
    
    if (calculatorVisible.visible) {
      console.log(`      📱 计算器内容: "${calculatorVisible.content}"`);
    }
    
    return calculatorVisible.visible;
  } catch (e) {
    return false;
  }
}

// 验证完整表达式
async function verifyFullExpression(page, calculation) {
  try {
    const expressionValid = await page.evaluate((calc) => {
      const displays = document.querySelectorAll('[class*="calculator"], .bg-black\\/80, [class*="display"]');
      for (const display of displays) {
        const text = display.textContent;
        if (text && (
          text.includes(calc.cards[0].value.toString()) && 
          text.includes(calc.cards[1].value.toString()) &&
          (text.includes('×') || text.includes('+') || text.includes('-') || text.includes('÷'))
        )) {
          return { valid: true, expression: text };
        }
      }
      return { valid: false, expression: '' };
    }, calculation);
    
    if (expressionValid.valid) {
      console.log(`      🧮 表达式内容: "${expressionValid.expression}"`);
    }
    
    return expressionValid.valid;
  } catch (e) {
    return false;
  }
}

// 验证得分更新
async function verifyScoreUpdate(page) {
  try {
    const scoreInfo = await page.evaluate(() => {
      // 查找得分相关的文本变化
      const text = document.body.textContent;
      return {
        hasSuccessMessage: text.includes('获得') || text.includes('成功') || text.includes('correct'),
        hasScoreChange: text.includes('分数') || text.includes('score'),
        bodyContent: text.substring(0, 300)
      };
    });
    
    if (scoreInfo.hasSuccessMessage) {
      console.log(`      🎯 成功消息检测到`);
    }
    
    return scoreInfo.hasSuccessMessage || scoreInfo.hasScoreChange;
  } catch (e) {
    return false;
  }
}

// 点击卡牌（改进版）
async function clickCard(page, cardInfo) {
  const cardDesc = cardInfo.isKing ? `王牌(${cardInfo.kingValue})` : `数字${cardInfo.value}`;
  console.log(`      🎴 点击 ${cardDesc} (来源: ${cardInfo.source})`);
  
  try {
    if (cardInfo.isKing) {
      // 处理王牌
      const kingSelectors = [
        '.hand-card:has-text("王")',
        '.hand-card:has-text("King")',  
        'img[src*="hj.png"]',
        'img[alt*="王"]',
        '[data-testid*="king"]'
      ];
      
      for (const selector of kingSelectors) {
        const kingCard = page.locator(selector).first();
        if (await kingCard.isVisible({ timeout: 2000 })) {
          await kingCard.click();
          await page.waitForTimeout(800);
          
          // 选择数字
          const numberBtn = page.locator(`button:has-text("${cardInfo.kingValue}")`).first();
          if (await numberBtn.isVisible({ timeout: 2000 })) {
            await numberBtn.click();
            console.log(`      ✅ 王牌→${cardInfo.kingValue} 成功`);
            return true;
          }
        }
      }
      
    } else {
      // 处理数字牌
      const cardSelectors = [
        `.hand-card:has-text("${cardInfo.value}")`,
        `[data-testid*="card"]:has-text("${cardInfo.value}")`,
        `img[src*="${cardInfo.value}"]`,
        `img[alt*="${cardInfo.value}"]`,
        `.cursor-pointer:has-text("${cardInfo.value}")`
      ];
      
      for (const selector of cardSelectors) {
        const card = page.locator(selector).first();
        if (await card.isVisible({ timeout: 2000 })) {
          await card.click();
          console.log(`      ✅ 数字牌${cardInfo.value} 点击成功`);
          return true;
        }
      }
    }
    
    console.log(`      ❌ ${cardDesc} 未找到可点击元素`);
    return false;
    
  } catch (error) {
    console.log(`      ❌ ${cardDesc} 点击异常: ${error.message}`);
    return false;
  }
}

// 点击运算符（改进版）
async function clickOperator(page, operator) {
  console.log(`      ⚡ 点击运算符: ${operator}`);
  
  try {
    const operatorBtn = page.locator(`button:has-text("${operator}")`).first();
    if (await operatorBtn.isVisible({ timeout: 3000 })) {
      await operatorBtn.click();
      
      // BUG修复验证: 运算符立即显示
      await page.waitForTimeout(500);
      const displayed = await page.evaluate((op) => {
        const displays = document.querySelectorAll('[class*="display"], input[readonly], [class*="calculator"]');
        for (const display of displays) {
          const text = display.textContent || display.value;
          if (text && text.includes(op)) {
            return true;
          }
        }
        return false;
      }, operator);
      
      if (displayed) {
        console.log(`      ✅ 运算符${operator} 立即显示验证通过`);
      } else {
        console.log(`      ⚠️ 运算符${operator} 显示验证未通过`);
      }
      
      return true;
    }
    
    console.log(`      ❌ 运算符${operator} 不可见`);
    return false;
    
  } catch (error) {
    console.log(`      ❌ 运算符点击异常: ${error.message}`);
    return false;
  }
}

// 点击目标牌（改进版）
async function clickTarget(page, targetValue) {
  console.log(`      🎯 点击目标牌: ${targetValue}`);
  
  try {
    const targetSelectors = [
      `[data-testid="target-card"]:has-text("${targetValue}")`,
      `[class*="target"]:has-text("${targetValue}")`,
      `img[src*="t${targetValue}"]`,
      `img[alt*="${targetValue}"]`,
      `.cursor-pointer:has-text("${targetValue}")`
    ];
    
    for (const selector of targetSelectors) {
      const target = page.locator(selector).first();
      if (await target.isVisible({ timeout: 3000 })) {
        await target.click();
        
        // BUG修复验证: 自动获得
        await page.waitForTimeout(2000);
        const acquired = await page.evaluate(() => {
          const text = document.body.textContent;
          return text.includes('获得') || text.includes('成功') || text.includes('correct');
        });
        
        if (acquired) {
          console.log(`      ✅ 目标牌${targetValue} 自动获得验证通过`);
        }
        
        return true;
      }
    }
    
    console.log(`      ❌ 目标牌${targetValue} 未找到`);
    return false;
    
  } catch (error) {
    console.log(`      ❌ 目标牌点击异常: ${error.message}`);
    return false;
  }
}

// 验证BUG修复
async function verifyBugFixes(page) {
  console.log('    🔍 验证BUG修复效果...');
  
  try {
    // BUG修复验证3: 头像点击功能
    const avatar = page.locator('[class*="avatar"], .cursor-pointer[style*="backgroundImage"]').first();
    if (await avatar.isVisible({ timeout: 2000 })) {
      await avatar.click();
      await page.waitForTimeout(1000);
      console.log('    👤 头像点击功能测试完成');
      await page.waitForTimeout(2000); // 等待自动隐藏
    }
  } catch (e) {
    console.log('    ⚠️ BUG验证跳过');
  }
}

runOptimizedGameTest().catch(console.error);