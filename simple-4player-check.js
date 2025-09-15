const { chromium } = require('playwright');

async function simple4PlayerCheck() {
    console.log('🎯 4人游戏UI简化验证');
    console.log('='.repeat(40));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 800
    });
    
    try {
        const context = await browser.newContext({
            viewport: { width: 475, height: 950 }
        });
        const page = await context.newPage();
        
        console.log('🌐 访问首页...');
        await page.goto('http://localhost:3000');
        await page.waitForTimeout(2000);
        
        console.log('🎮 进入多人游戏...');
        await page.click('a[href="/multiplayer"]');
        await page.waitForTimeout(3000);
        
        console.log('🏠 创建房间并添加3个AI...');
        await page.click('button:has-text("创建房间")');
        await page.waitForTimeout(1000);
        
        // 输入房间名称
        const nameInput = await page.$('input[type="text"]');
        if (nameInput) {
            await nameInput.fill('测试房间');
            await page.waitForTimeout(500);
        }
        
        await page.click('button:has-text("🚀 创建房间")');
        await page.waitForTimeout(3000);
        
        // 快速添加3个AI
        for (let i = 1; i <= 3; i++) {
            await page.click('button:has-text("🤖 添加虚拟对手")');
            await page.waitForTimeout(1500);
        }
        
        // 检查玩家数
        const roomText = await page.textContent('body');
        const playerMatch = roomText.match(/(\d+)\/4/);
        const players = playerMatch ? parseInt(playerMatch[1]) : 1;
        console.log(`👥 房间玩家: ${players}/4`);
        
        if (players === 4) {
            console.log('✅ 成功创建4人房间');
            
            // 开始游戏
            console.log('🎮 开始4人游戏...');
            await page.click('button:has-text("🎯 开始游戏")');
            await page.waitForTimeout(8000);
            
            const gameStarted = page.url().includes('/game/');
            console.log(`🎮 游戏启动: ${gameStarted ? '✅ 成功' : '❌ 失败'}`);
            
            if (gameStarted) {
                console.log('\\n🔍 检查4人游戏UI...');
                await page.waitForTimeout(5000);
                
                const uiCheck = await page.evaluate(() => {
                    // 目标牌检查
                    const targetCards = document.querySelectorAll('.grid > div').length;
                    
                    // 手牌检查  
                    const handCards = document.querySelectorAll('[data-testid="hand-card"]').length;
                    
                    // 头像检查
                    const avatars = document.querySelectorAll('[style*="avatar"][style*="background"]').length;
                    
                    // 昵称检查
                    const nicknames = document.querySelectorAll('div[class*="bg-black/70"]').length;
                    
                    // 分数检查
                    const scores = document.querySelectorAll('div[class*="bg-yellow-500"]').length;
                    
                    return { targetCards, handCards, avatars, nicknames, scores };
                });
                
                console.log('🎨 4人游戏UI验证结果:');
                console.log(`   🎯 目标牌: ${uiCheck.targetCards}张 (应该4张)`);
                console.log(`   🃏 手牌: ${uiCheck.handCards}张 (应该≥1张)`);
                console.log(`   👤 头像: ${uiCheck.avatars}个 (应该≥3个对手)`);
                console.log(`   📛 昵称: ${uiCheck.nicknames}个 (应该≥3个对手)`);
                console.log(`   📊 分数: ${uiCheck.scores}个 (应该≥3个对手)`);
                
                // guize.md核心规则检查
                const rule4_1 = uiCheck.targetCards === 4;        // 4张目标牌
                const rule4_2 = uiCheck.handCards >= 1;           // 起始手牌
                const rule4people = uiCheck.avatars >= 3;         // 3个AI对手
                const ruleNicknames = uiCheck.nicknames >= 3;     // 对手昵称显示
                
                console.log('\\n📋 guize.md关键规则验证:');
                console.log(`   ${rule4_1 ? '✅' : '❌'} [4.1] 桌面中央4张目标牌`);
                console.log(`   ${rule4_2 ? '✅' : '❌'} [4.2] 每位玩家起始手牌`);
                console.log(`   ${rule4people ? '✅' : '❌'} [4人] 3个AI对手头像显示`);
                console.log(`   ${ruleNicknames ? '✅' : '❌'} [4人] 3个AI对手昵称显示`);
                
                const passCount = [rule4_1, rule4_2, rule4people, ruleNicknames].filter(Boolean).length;
                console.log(`\\n🎯 规则通过: ${passCount}/4 条`);
                
                if (passCount === 4) {
                    console.log('🎉 4人游戏UI完全符合guize.md规则！');
                } else if (passCount >= 3) {
                    console.log('✅ 4人游戏UI基本符合规则，少数问题待修复');
                } else {
                    console.log('⚠️ 4人游戏UI存在较多问题需要修复');
                }
                
            } else {
                console.log('❌ 游戏启动失败');
            }
        } else {
            console.log('❌ 4人房间创建失败');
        }
        
        console.log('\\n⏳ 保持窗口60秒观察游戏...');
        await page.waitForTimeout(60000);
        
    } catch (error) {
        console.log(`❌ 验证失败: ${error.message}`);
        console.error(error);
    } finally {
        await browser.close();
        console.log('\\n🏁 4人游戏UI验证结束');
    }
}

simple4PlayerCheck().catch(console.error);