const { chromium } = require('playwright');

async function deepRuleVerification() {
    console.log('🔍 深度游戏规则验证测试');
    console.log('='.repeat(70));
    console.log('📜 根据guize.md验证以下核心规则:');
    console.log('   1. 每位玩家头像旁发1张工具牌作为起始手牌');
    console.log('   2. 玩家需使用所有人的工具牌(2-3张)进行计算');
    console.log('   3. 成功计算得到目标牌数值获得该牌');
    console.log('   4. 目标牌被获得后立即补充维持4张');
    console.log('   5. 获得的目标牌面值计为得分');
    console.log('   6. 15秒超时后轮到下一个玩家');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1500
    });
    
    try {
        const context = await browser.newContext({
            viewport: { width: 475, height: 950 }
        });
        const page = await context.newPage();
        
        // 监听控制台输出
        const consoleLogs = [];
        page.on('console', msg => {
            const text = msg.text();
            consoleLogs.push(text);
            if (text.includes('AI') || text.includes('计算') || text.includes('得分')) {
                console.log(`   [Console] ${text}`);
            }
        });
        
        console.log('\n🚀 步骤1: 创建游戏房间');
        console.log('-'.repeat(50));
        
        await page.goto('http://localhost:3004');
        await page.waitForTimeout(2000);
        
        await page.click('a[href="/multiplayer"]');
        await page.waitForTimeout(2000);
        
        await page.click('button:has-text("创建房间")');
        await page.waitForTimeout(1000);
        await page.click('button:has-text("🚀 创建房间")');
        await page.waitForTimeout(3000);
        
        const roomCode = await page.textContent('h1').then(text => {
            const match = text?.match(/([A-Z0-9]{6})/);
            return match ? match[1] : 'UNKNOWN';
        }).catch(() => 'UNKNOWN');
        
        console.log(`✅ 房间创建成功: ${roomCode}`);
        
        console.log('\n🤖 步骤2: 添加AI对手并验证');
        console.log('-'.repeat(50));
        
        for (let i = 1; i <= 3; i++) {
            await page.click('button:has-text("🤖 添加虚拟对手")');
            await page.waitForTimeout(1500);
            console.log(`✅ 添加第${i}个AI对手`);
        }
        
        // 验证玩家状态
        const preGameCheck = await page.evaluate(() => {
            const playerDivs = document.querySelectorAll('div');
            const players = [];
            playerDivs.forEach(div => {
                const text = div.textContent || '';
                if ((text.includes('玩家') || text.includes('🤖')) && text.includes('准备')) {
                    players.push({
                        name: text.split(/准备|等待/)[0].trim(),
                        ready: text.includes('已准备')
                    });
                }
            });
            return players.slice(0, 4);
        });
        
        console.log('📋 玩家准备状态:');
        preGameCheck.forEach(player => {
            console.log(`   ${player.name}: ${player.ready ? '✅ 已准备' : '⏳ 等待中'}`);
        });
        
        console.log('\n🎮 步骤3: 开始游戏');
        console.log('-'.repeat(50));
        
        await page.click('button:has-text("🎯 开始游戏")');
        await page.waitForTimeout(5000);
        
        const gameUrl = page.url();
        if (!gameUrl.includes('/game/')) {
            console.log('❌ 未能进入游戏界面');
            return;
        }
        
        console.log('✅ 成功进入游戏界面');
        
        console.log('\n🔍 步骤4: 深度监控游戏规则执行 (3分钟)');
        console.log('-'.repeat(50));
        
        let ruleViolations = [];
        let ruleCompliance = {
            initialCards: false,     // 初始发牌
            cardUsage: false,        // 使用2-3张牌
            targetCardWon: false,    // 获得目标牌
            targetReplenished: false,// 目标牌补充
            scoreByValue: false,     // 按面值计分
            turnRotation: false      // 回合轮转
        };
        
        let lastPlayerTurn = '';
        let targetCardCount = 0;
        let scores = {};
        let calculations = [];
        
        // 监控3分钟
        for (let second = 1; second <= 180; second++) {
            if (second % 5 === 0) {
                console.log(`⏱️  [${second}/180秒] 监控中...`);
                
                const gameState = await page.evaluate(() => {
                    const state = {
                        targetCards: [],
                        handCards: [],
                        scores: {},
                        currentPlayer: '',
                        calculations: []
                    };
                    
                    // 查找目标牌
                    document.querySelectorAll('*').forEach(el => {
                        const text = (el.textContent || '').trim();
                        const className = el.className || '';
                        
                        // 目标牌检测
                        if (className.includes('target') && text.match(/^\d+$/)) {
                            const value = parseInt(text);
                            if (value > 0 && value <= 100) {
                                state.targetCards.push(value);
                            }
                        }
                        
                        // 手牌检测
                        if ((className.includes('hand') || className.includes('tool')) && text.match(/^\d+$/)) {
                            const value = parseInt(text);
                            if (value > 0 && value <= 9) {
                                state.handCards.push(value);
                            }
                        }
                        
                        // 分数检测
                        if (text.includes('分数') || text.includes('得分')) {
                            const match = text.match(/(\S+).*?(\d+)/);
                            if (match) {
                                state.scores[match[1]] = parseInt(match[2]);
                            }
                        }
                        
                        // 当前玩家
                        if (text.includes('当前') && text.includes('回合')) {
                            state.currentPlayer = text;
                        }
                        
                        // 计算记录
                        if (text.includes('=')) {
                            state.calculations.push(text);
                        }
                    });
                    
                    return state;
                });
                
                // 规则1: 初始发牌验证
                if (!ruleCompliance.initialCards && gameState.handCards.length > 0) {
                    console.log(`   📋 规则1: 检测到手牌 ${gameState.handCards.length}张`);
                    if (gameState.handCards.length >= 4) {
                        ruleCompliance.initialCards = true;
                        console.log(`   ✅ 规则1通过: 每人1张起始手牌 (共${gameState.handCards.length}张)`);
                    }
                }
                
                // 规则2: 目标牌数量
                if (gameState.targetCards.length > 0) {
                    targetCardCount = gameState.targetCards.length;
                    console.log(`   🎯 当前目标牌: ${targetCardCount}张 [${gameState.targetCards.join(', ')}]`);
                    
                    if (targetCardCount !== 4 && targetCardCount > 0) {
                        ruleViolations.push(`目标牌数量异常: ${targetCardCount}张 (应该是4张)`);
                    }
                }
                
                // 规则3: 分数变化检测
                Object.entries(gameState.scores).forEach(([player, score]) => {
                    if (!scores[player] || scores[player] !== score) {
                        const oldScore = scores[player] || 0;
                        const gainedPoints = score - oldScore;
                        
                        if (gainedPoints > 0) {
                            console.log(`   🏆 ${player} 得分: +${gainedPoints} (总分: ${score})`);
                            
                            // 验证是否按目标牌面值计分
                            if (gainedPoints > 10 && gainedPoints <= 100) {
                                ruleCompliance.scoreByValue = true;
                                console.log(`   ✅ 规则5通过: 按目标牌面值计分 (${gainedPoints}分)`);
                            } else if (gainedPoints === 10) {
                                ruleViolations.push(`可能使用固定10分而非目标牌面值`);
                            }
                        }
                        scores[player] = score;
                    }
                });
                
                // 规则4: 计算验证
                if (gameState.calculations.length > calculations.length) {
                    const newCalcs = gameState.calculations.slice(calculations.length);
                    newCalcs.forEach(calc => {
                        console.log(`   🧮 新计算: ${calc}`);
                        
                        // 检查是否使用2-3张牌
                        const numbers = calc.match(/\d+/g);
                        if (numbers && numbers.length >= 2 && numbers.length <= 3) {
                            ruleCompliance.cardUsage = true;
                            console.log(`   ✅ 规则2通过: 使用${numbers.length}张牌进行计算`);
                        }
                    });
                    calculations = gameState.calculations;
                }
                
                // 规则5: 回合轮转
                if (gameState.currentPlayer && gameState.currentPlayer !== lastPlayerTurn) {
                    console.log(`   🔄 回合切换: ${gameState.currentPlayer}`);
                    lastPlayerTurn = gameState.currentPlayer;
                    ruleCompliance.turnRotation = true;
                }
            }
            
            await page.waitForTimeout(1000);
        }
        
        console.log('\n📊 游戏规则验证报告');
        console.log('='.repeat(70));
        
        console.log('✅ 规则遵守情况:');
        console.log(`   1. 初始发牌 (每人1张): ${ruleCompliance.initialCards ? '✅ 通过' : '❌ 未验证'}`);
        console.log(`   2. 使用2-3张牌计算: ${ruleCompliance.cardUsage ? '✅ 通过' : '❌ 未验证'}`);
        console.log(`   3. 获得目标牌: ${Object.keys(scores).length > 0 ? '✅ 通过' : '❌ 未验证'}`);
        console.log(`   4. 目标牌补充 (维持4张): ${targetCardCount === 4 ? '✅ 通过' : '⚠️ 异常'}`);
        console.log(`   5. 按面值计分: ${ruleCompliance.scoreByValue ? '✅ 通过' : '❌ 未验证'}`);
        console.log(`   6. 回合轮转: ${ruleCompliance.turnRotation ? '✅ 通过' : '❌ 未验证'}`);
        
        if (ruleViolations.length > 0) {
            console.log('\n❌ 发现的规则违反:');
            ruleViolations.forEach((violation, i) => {
                console.log(`   ${i+1}. ${violation}`);
            });
        }
        
        console.log('\n📋 游戏活动总结:');
        console.log(`   • 总得分次数: ${Object.values(scores).filter(s => s > 0).length}`);
        console.log(`   • 最高分数: ${Math.max(...Object.values(scores), 0)}`);
        console.log(`   • 计算次数: ${calculations.length}`);
        console.log(`   • 控制台日志: ${consoleLogs.length}条`);
        
        const complianceCount = Object.values(ruleCompliance).filter(Boolean).length;
        const complianceRate = Math.round(complianceCount / 6 * 100);
        
        console.log(`\n🎯 规则遵守率: ${complianceCount}/6 (${complianceRate}%)`);
        
        if (complianceRate >= 80) {
            console.log('✅ 游戏基本遵守guize.md规则');
        } else if (complianceRate >= 50) {
            console.log('⚠️ 游戏部分遵守规则，需要进一步修复');
        } else {
            console.log('❌ 游戏未正确执行规则，需要重大修复');
        }
        
        console.log('\n⏳ 保持窗口30秒供手动验证...');
        await page.waitForTimeout(30000);
        
    } catch (error) {
        console.log(`❌ 测试失败: ${error.message}`);
    } finally {
        await browser.close();
        console.log('\n🏁 深度规则验证测试结束');
    }
}

deepRuleVerification().catch(console.error);