/**
 * 当前状态可用组合测试
 * 基于实际游戏状态测试可行的计算组合
 */

const { chromium } = require('playwright');

async function testCurrentStateCalculations() {
  console.log('🔍 测试当前游戏状态的可用计算组合\\n');
  
  // 基于真实测试看到的数据
  const currentState = {
    myCards: [3], // 我的手牌：黑色3
    otherCards: [8, 6, 3], // 其他玩家：智能小助手8, 算术大师6, 快算高手3  
    targets: [25, 20, 15, 63], // 目标牌
    isMyTurn: false, // 当前不是我的回合
    currentPlayer: '算术大师'
  };
  
  console.log('📊 当前游戏状态:');
  console.log(`  👤 当前玩家: ${currentState.currentPlayer}`);
  console.log(`  🃏 我的手牌: [${currentState.myCards.join(', ')}]`);
  console.log(`  🃏 其他玩家工具牌: [${currentState.otherCards.join(', ')}]`);
  console.log(`  🎯 目标牌: [${currentState.targets.join(', ')}]`);
  console.log(`  ⏰ 是否我的回合: ${currentState.isMyTurn}\\n`);
  
  // 分析问题
  console.log('🔍 问题分析:');
  console.log('  1. 用户想测试 4×6=24，但:');
  console.log('     ❌ 当前没有数字4');
  console.log('     ❌ 当前没有目标牌24');
  console.log('     ❌ 当前不是用户的回合\\n');
  
  // 计算当前可行的组合
  console.log('🧮 基于guize9.md规则，计算当前可行组合:');
  console.log('   (如果能使用所有人的工具牌: 3, 8, 6, 3)\\n');
  
  const allCards = [...currentState.myCards, ...currentState.otherCards];
  const possibleCalculations = [];
  
  // 2张牌组合
  for (let i = 0; i < allCards.length; i++) {
    for (let j = i + 1; j < allCards.length; j++) {
      const card1 = allCards[i];
      const card2 = allCards[j];
      
      const operations = [
        { op: '+', result: card1 + card2, expr: `${card1} + ${card2}` },
        { op: '-', result: Math.abs(card1 - card2), expr: `${Math.max(card1, card2)} - ${Math.min(card1, card2)}` },
        { op: '×', result: card1 * card2, expr: `${card1} × ${card2}` },
        { op: '÷', result: card2 !== 0 ? (card1 % card2 === 0 ? card1 / card2 : card2 % card1 === 0 ? card2 / card1 : null) : null, 
          expr: card1 > card2 ? `${card1} ÷ ${card2}` : `${card2} ÷ ${card1}` }
      ];
      
      for (const op of operations) {
        if (op.result !== null && currentState.targets.includes(op.result)) {
          possibleCalculations.push({
            expression: op.expr,
            result: op.result,
            cards: 2
          });
        }
      }
    }
  }
  
  // 3张牌组合 (常见模式)
  for (let i = 0; i < allCards.length; i++) {
    for (let j = i + 1; j < allCards.length; j++) {
      for (let k = j + 1; k < allCards.length; k++) {
        const card1 = allCards[i];
        const card2 = allCards[j];
        const card3 = allCards[k];
        
        const combinations = [
          { result: (card1 + card2) * card3, expr: `(${card1} + ${card2}) × ${card3}` },
          { result: Math.abs(card1 - card2) * card3, expr: `(${Math.max(card1, card2)} - ${Math.min(card1, card2)}) × ${card3}` },
          { result: card1 * card2 + card3, expr: `${card1} × ${card2} + ${card3}` },
          { result: Math.abs(card1 * card2 - card3), expr: `${card1} × ${card2} - ${card3}` }
        ];
        
        for (const combo of combinations) {
          if (combo.result > 0 && currentState.targets.includes(combo.result)) {
            possibleCalculations.push({
              expression: combo.expr,
              result: combo.result,
              cards: 3
            });
          }
        }
      }
    }
  }
  
  // 输出结果
  if (possibleCalculations.length > 0) {
    console.log('✅ 找到可行的计算组合:');
    possibleCalculations.forEach((calc, index) => {
      console.log(`  ${index + 1}. ${calc.expression} = ${calc.result} (${calc.cards}张牌)`);
    });
  } else {
    console.log('❌ 当前状态下没有可行的计算组合');
  }
  
  console.log('\\n💡 建议:');
  if (!currentState.isMyTurn) {
    console.log('  1. 等待轮到你的回合');
  }
  if (possibleCalculations.length === 0) {
    console.log('  2. 等待下一轮发牌，可能会有4和目标牌24');
  }
  console.log('  3. 确保游戏正确实现了guize9.md的"使用所有人工具牌"规则');
  
  console.log('\\n🔧 需要修复的技术问题:');
  console.log('  1. 检查 isDisabled={!isMyTurn} 是否应该允许点击其他玩家的工具牌');
  console.log('  2. 验证 handleCardSelect 是否正确处理其他玩家的工具牌');
  console.log('  3. 确保自动提交逻辑能正确验证混合卡牌的计算');
}

// 模拟实际点击测试
async function simulateRealClickTest() {
  console.log('\\n🎮 模拟实际点击测试 (如果轮到用户回合)\\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1500
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  // 监控DEBUG信息
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('DEBUG') || text.includes('TARGET') || text.includes('AUTO SUBMIT')) {
      console.log(`🐛 [控制台] ${text}`);
    }
  });
  
  try {
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(2000);
    
    // 使用现有房间或加入游戏
    const battleLink = page.locator('a[href="/multiplayer"]').first();
    if (await battleLink.isVisible()) {
      await battleLink.click();
      await page.waitForTimeout(2000);
    }
    
    console.log('🎮 进入游戏界面，等待轮到用户回合...');
    console.log('📋 请手动操作:');
    console.log('  1. 等待轮到你的回合');
    console.log('  2. 尝试点击你的工具牌和其他玩家的工具牌');
    console.log('  3. 测试是否能选择多张来自不同玩家的工具牌');
    console.log('  4. 验证计算逻辑和目标牌获得');
    
    console.log('\\n🔄 浏览器将保持开启60秒供手动测试...');
    await page.waitForTimeout(60000);
    
  } catch (error) {
    console.error(`❌ 模拟测试异常: ${error.message}`);
  } finally {
    await browser.close();
    console.log('\\n👋 模拟测试结束');
  }
}

// 运行测试
async function runTests() {
  await testCurrentStateCalculations();
  
  console.log('\\n' + '='.repeat(60));
  console.log('是否要运行实际点击模拟测试? (将打开浏览器)');
  console.log('按 Ctrl+C 取消，或等待5秒自动开始...');
  
  // 等待5秒，给用户取消的机会
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  await simulateRealClickTest();
}

runTests().catch(console.error);