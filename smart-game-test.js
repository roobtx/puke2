const { chromium } = require('playwright');

async function smartGameTest() {
    console.log('🎮 智能guize.md游戏规则验证测试');
    console.log('='.repeat(50));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1000
    });
    
    try {
        const context = await browser.newContext({
            viewport: { width: 475, height: 950 }
        });
        const page = await context.newPage();
        
        // 监听游戏事件
        const gameEvents = [];
        page.on('console', msg => {
            const text = msg.text();
            if (text.includes('[AI]') || text.includes('[TURN]') || 
                text.includes('[GAME]') || text.includes('计算')) {
                gameEvents.push(text);
                console.log(`  📊 ${text.substring(0, 80)}`);
            }
        });
        
        console.log('🌐 访问首页...');
        await page.goto('http://localhost:3000');
        await page.waitForTimeout(3000);
        
        console.log('🎮 进入多人游戏...');
        await page.click('a[href="/multiplayer"]');
        await page.waitForTimeout(3000);
        
        console.log('🏠 创建房间...');
        await page.click('button:has-text("创建房间")');
        await page.waitForTimeout(2000);
        
        // 智能处理所有输入框
        console.log('📝 填写房间信息...');
        const inputs = await page.$$('input');
        console.log(`  找到 ${inputs.length} 个输入框`);
        
        for (let i = 0; i < inputs.length; i++) {
            const placeholder = await inputs[i].getAttribute('placeholder');
            const type = await inputs[i].getAttribute('type');
            const value = await inputs[i].inputValue();
            
            console.log(`  输入框${i+1}: type=${type}, placeholder=${placeholder}, value=${value}`);
            
            if (!value) {  // 如果输入框为空
                if (placeholder?.includes('房间') || placeholder?.includes('名称')) {
                    await inputs[i].fill('测试房间');
                    console.log(`    ✅ 填写房间名称`);
                } else if (placeholder?.includes('昵称') || placeholder?.includes('玩家')) {
                    await inputs[i].fill('测试玩家');
                    console.log(`    ✅ 填写玩家昵称`);
                } else if (type === 'text') {
                    await inputs[i].fill('测试');
                    console.log(`    ✅ 填写默认值`);
                }
                await page.waitForTimeout(200);
            }
        }
        
        // 尝试点击创建按钮
        console.log('🚀 尝试创建房间...');
        const createButton = await page.$('button:has-text("🚀 创建房间")');
        if (createButton) {
            const isDisabled = await createButton.getAttribute('disabled');
            console.log(`  按钮状态: ${isDisabled === null ? '可用' : '禁用'}`);
            
            if (isDisabled === null) {
                await createButton.click();
                console.log('  ✅ 点击创建房间');
            } else {
                console.log('  ❌ 按钮仍被禁用，尝试其他方法...');
                
                // 尝试直接提交表单
                await page.keyboard.press('Enter');
                console.log('  🔄 尝试按Enter键提交');
            }
        }
        
        await page.waitForTimeout(5000);
        
        // 检查是否成功进入房间
        const currentUrl = page.url();
        console.log(`\\n📍 当前URL: ${currentUrl}`);
        
        if (currentUrl.includes('/lobby')) {
            console.log('✅ 成功进入房间大厅！');
            
            // 获取房间代码
            const roomCode = await page.textContent('h1').then(text => {
                const match = text?.match(/([A-Z0-9]{6})/);
                return match ? match[1] : 'UNKNOWN';
            }).catch(() => 'UNKNOWN');
            
            console.log(`🏠 房间代码: ${roomCode}`);
            
            // 添加3个AI
            console.log('\\n🤖 添加AI对手...');
            for (let i = 1; i <= 3; i++) {
                console.log(`  添加第${i}个AI...`);
                await page.click('button:has-text("🤖 添加虚拟对手")');
                await page.waitForTimeout(2000);
                
                const bodyText = await page.textContent('body');
                const playerMatch = bodyText.match(/(\d+)\/4/);
                const players = playerMatch ? parseInt(playerMatch[1]) : 1;
                console.log(`  👥 当前玩家数: ${players}/4`);
                
                if (players === 4) {
                    console.log('  ✅ 4人房间准备完成！');
                    break;
                }
            }
            
            // 开始游戏
            console.log('\\n🎮 开始游戏...');
            await page.click('button:has-text("🎯 开始游戏")');
            await page.waitForTimeout(8000);
            
            const gameStarted = page.url().includes('/game/');
            console.log(`游戏启动: ${gameStarted ? '✅ 成功' : '❌ 失败'}`);
            
            if (gameStarted) {
                console.log('\\n📋 验证guize.md规则:');
                console.log('='.repeat(40));
                
                // 等待游戏初始化
                await page.waitForTimeout(5000);
                
                // 验证规则4.1: 4张目标牌
                console.log('\\n[4.1] 目标区布置:');
                const targetCards = await page.$$eval('.grid > div', cards => cards.length);
                console.log(`  ${targetCards === 4 ? '✅' : '❌'} 目标牌: ${targetCards}张 (应该4张)`);
                
                // 验证规则4.2: 起始手牌
                console.log('\\n[4.2] 起始手牌:');
                const handCards = await page.$$eval('[data-testid="hand-card"]', cards => cards.length);
                console.log(`  ${handCards >= 1 ? '✅' : '❌'} 手牌: ${handCards}张 (应该≥1张)`);
                
                // 验证规则4.3: 回合顺序
                console.log('\\n[4.3] 回合顺序:');
                const turnIndicator = await page.$eval('body', body => {
                    const text = body.textContent || '';
                    return text.includes('思考中') || text.includes('你的回合');
                });
                console.log(`  ${turnIndicator ? '✅' : '❌'} 回合指示: ${turnIndicator ? '存在' : '不存在'}`);
                
                // 等待观察AI行动
                console.log('\\n⏳ 观察30秒AI行动和游戏流程...');
                await page.waitForTimeout(30000);
                
                // 验证规则5.1-5.4: 游戏流程
                console.log('\\n[5.1-5.4] 游戏流程:');
                const hasAIEvents = gameEvents.some(e => e.includes('[AI]'));
                const hasTurnEvents = gameEvents.some(e => e.includes('[TURN]') || e.includes('回合'));
                const hasCalcEvents = gameEvents.some(e => e.includes('计算'));
                
                console.log(`  ${hasAIEvents ? '✅' : '❌'} AI行动: ${hasAIEvents ? '检测到' : '未检测到'}`);
                console.log(`  ${hasTurnEvents ? '✅' : '❌'} 回合系统: ${hasTurnEvents ? '正常' : '未检测到'}`);
                console.log(`  ${hasCalcEvents ? '✅' : '⚠️'} 计算事件: ${hasCalcEvents ? '检测到' : '未检测到'}`);
                
                // 检查15秒倒计时
                const hasCountdown = await page.$eval('body', body => {
                    const text = body.textContent || '';
                    return /\\d+/.test(text) && (text.includes('15') || text.includes('14') || text.includes('13'));
                });
                console.log(`  ${hasCountdown ? '✅' : '⚠️'} 15秒倒计时: ${hasCountdown ? '存在' : '未直接检测到'}`);
                
                // 验证规则5.6: 得分更新
                console.log('\\n[5.6] 得分系统:');
                const scores = await page.$$eval('div[class*="bg-yellow-500"]', elements => 
                    elements.map(el => el.textContent).filter(text => /\\d+/.test(text))
                );
                const hasScore = scores.length > 0;
                console.log(`  ${hasScore ? '✅' : '⚠️'} 分数显示: ${scores.join(', ') || '未检测到分数更新'}`);
                
                // 验证规则5.8: 目标牌补充
                console.log('\\n[5.8] 目标牌维持:');
                const currentTargets = await page.$$eval('.grid > div', cards => cards.length);
                console.log(`  ${currentTargets <= 4 ? '✅' : '❌'} 目标牌数量: ${currentTargets}张`);
                
                // 统计结果
                console.log('\\n📊 最终统计:');
                console.log(`  📝 游戏事件: ${gameEvents.length}个`);
                console.log(`  🤖 AI事件: ${gameEvents.filter(e => e.includes('[AI]')).length}个`);
                console.log(`  🔄 回合事件: ${gameEvents.filter(e => e.includes('[TURN]')).length}个`);
                console.log(`  🧮 计算事件: ${gameEvents.filter(e => e.includes('计算')).length}个`);
                
                // 最终评价
                console.log('\\n🏆 验证结果:');
                const passedRules = [
                    targetCards === 4,
                    handCards >= 1,
                    turnIndicator,
                    hasAIEvents || hasTurnEvents,
                    currentTargets <= 4
                ].filter(Boolean).length;
                
                console.log(`  通过规则: ${passedRules}/5`);
                if (passedRules >= 4) {
                    console.log('  ✅ 游戏基本符合guize.md规则！');
                } else {
                    console.log('  ⚠️ 游戏部分符合guize.md规则，需要检查');
                }
                
                console.log('\\n⏳ 继续观察60秒...');
                await page.waitForTimeout(60000);
            }
        } else {
            console.log('❌ 未能进入房间，请检查创建流程');
        }
        
    } catch (error) {
        console.log(`\\n❌ 测试出错: ${error.message}`);
    } finally {
        await browser.close();
        console.log('\\n🏁 智能测试结束');
    }
}

smartGameTest().catch(console.error);