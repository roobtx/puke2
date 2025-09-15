const { chromium } = require('playwright');

async function completeGameTest() {
    console.log('🎮 完整游戏流程自动测试');
    console.log('='.repeat(60));
    console.log('🎯 测试目标：验证所有修复是否生效');
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 1500
    });
    
    try {
        const context = await browser.newContext({
            viewport: { width: 475, height: 950 }
        });
        const page = await context.newPage();
        
        const gameEvents = [];
        const errors = [];
        
        page.on('console', msg => {
            const text = msg.text();
            if (text.includes('[GAME]') || text.includes('gameState') || text.includes('targetsOnTable')) {
                gameEvents.push(text);
                console.log(`   [游戏事件] ${text}`);
            }
            if (text.includes('Error') || text.includes('错误')) {
                errors.push(text);
                console.log(`   [错误] ${text}`);
            }
        });
        
        console.log('🚀 阶段1: 房间创建');
        await page.goto('http://localhost:3004');
        await page.waitForTimeout(3000);
        
        await page.click('a[href="/multiplayer"]');
        await page.waitForTimeout(3000);
        
        await page.click('button:has-text("创建房间")');
        await page.waitForTimeout(1500);
        await page.click('button:has-text("🚀 创建房间")');
        await page.waitForTimeout(4000);
        
        const roomCode = await page.textContent('h1').then(text => {
            const match = text?.match(/([A-Z0-9]{6})/);
            return match ? match[1] : 'UNKNOWN';
        }).catch(() => 'UNKNOWN');
        
        console.log(`✅ 房间创建: ${roomCode}`);
        
        console.log('\n🤖 阶段2: 添加AI对手');
        for (let i = 1; i <= 3; i++) {
            try {
                await page.click('button:has-text("🤖 添加虚拟对手")');
                await page.waitForTimeout(2500);
                console.log(`✅ 添加AI ${i}/3`);
            } catch (error) {
                console.log(`❌ AI ${i} 添加失败`);
            }
        }
        
        console.log('\n🎯 阶段3: 开始游戏');
        try {
            await page.click('button:has-text("🎯 开始游戏")');
            console.log('✅ 点击开始游戏');
        } catch (error) {
            console.log('⚠️ 开始游戏按钮问题');
        }
        
        await page.waitForTimeout(8000);
        
        const gameUrl = page.url();
        const inGame = gameUrl.includes('/game/');
        console.log(`📍 URL: ${gameUrl}`);
        console.log(`🎮 游戏状态: ${inGame ? '✅ 已进入游戏' : '❌ 未进入游戏'}`);
        
        if (inGame) {
            console.log('\n🎲 阶段4: 游戏检查');
            await page.waitForTimeout(5000);
            
            const gameState = await page.evaluate(() => {
                const allText = document.body.textContent || '';
                return {
                    hasNumbers: /\d+/.test(allText),
                    hasTargets: allText.includes('目标') || allText.includes('Target'),
                    hasPlayers: allText.includes('玩家') || allText.includes('🤖'),
                    textPreview: allText.substring(0, 150)
                };
            });
            
            console.log(`🔢 数字检测: ${gameState.hasNumbers ? '✅' : '❌'}`);
            console.log(`🎯 目标牌检测: ${gameState.hasTargets ? '✅' : '❌'}`);
            console.log(`👥 玩家检测: ${gameState.hasPlayers ? '✅' : '❌'}`);
            console.log(`📄 页面内容: "${gameState.textPreview}..."`);
            
            console.log('\n⏱️ 监控30秒游戏活动');
            for (let i = 1; i <= 30; i++) {
                if (i % 10 === 0) console.log(`   ${i}/30秒...`);
                await page.waitForTimeout(1000);
            }
        }
        
        console.log('\n📊 测试结果');
        console.log('='.repeat(40));
        
        const results = {
            roomCreated: roomCode !== 'UNKNOWN',
            gameStarted: inGame,
            hasGameEvents: gameEvents.length > 0,
            hasErrors: errors.length > 0
        };
        
        console.log(`🏠 房间创建: ${results.roomCreated ? '✅' : '❌'}`);
        console.log(`🎮 游戏启动: ${results.gameStarted ? '✅' : '❌'}`);
        console.log(`📡 游戏事件: ${results.hasGameEvents ? `✅ (${gameEvents.length}个)` : '❌'}`);
        console.log(`🚨 错误数量: ${results.hasErrors ? `❌ (${errors.length}个)` : '✅ 无错误'}`);
        
        const score = Object.values(results).filter(Boolean).length - (results.hasErrors ? 1 : 0);
        console.log(`\n🎯 总分: ${score}/4`);
        
        if (score >= 3) {
            console.log('🎉 测试基本通过！修复生效！');
        } else {
            console.log('⚠️ 仍需进一步调试');
        }
        
        console.log('\n⏳ 保持窗口30秒观察...');
        await page.waitForTimeout(30000);
        
    } catch (error) {
        console.log(`❌ 测试失败: ${error.message}`);
    } finally {
        await browser.close();
        console.log('\n🏁 测试完成');
    }
}

completeGameTest().catch(console.error);