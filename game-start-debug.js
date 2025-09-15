const { chromium } = require('playwright');

async function gameStartDebug() {
    console.log('🔍 游戏启动失败诊断');
    console.log('='.repeat(50));
    
    const browser = await chromium.launch({ 
        headless: false,
        slowMo: 2000
    });
    
    try {
        const context = await browser.newContext({
            viewport: { width: 475, height: 950 }
        });
        const page = await context.newPage();
        
        // 监听所有网络活动
        page.on('request', request => {
            if (request.url().includes('start_game') || request.url().includes('socket.io')) {
                console.log(`   [请求] ${request.method()} ${request.url()}`);
            }
        });
        
        page.on('response', response => {
            if (response.url().includes('start_game') || response.url().includes('socket.io')) {
                console.log(`   [响应] ${response.status()} ${response.url()}`);
            }
        });
        
        // 监听WebSocket事件
        const wsEvents = [];
        page.on('console', msg => {
            const text = msg.text();
            if (text.includes('start_game') || text.includes('开始游戏') || 
                text.includes('startGame') || text.includes('[GAME]') ||
                text.includes('游戏状态') || text.includes('ERROR')) {
                wsEvents.push(text);
                console.log(`   [WS事件] ${text}`);
            }
        });
        
        console.log('1️⃣ 创建房间和添加AI');
        await page.goto('http://localhost:3004');
        await page.waitForTimeout(2000);
        
        await page.click('a[href="/multiplayer"]');
        await page.waitForTimeout(2000);
        
        await page.click('button:has-text("创建房间")');
        await page.waitForTimeout(1000);
        await page.click('button:has-text("🚀 创建房间")');
        await page.waitForTimeout(3000);
        
        // 添加AI
        for (let i = 1; i <= 3; i++) {
            await page.click('button:has-text("🤖 添加虚拟对手")');
            await page.waitForTimeout(2000);
        }
        
        console.log('\\n2️⃣ 检查开始游戏前状态');
        const preStartState = await page.evaluate(() => {
            // 检查按钮状态
            const startButtons = Array.from(document.querySelectorAll('button'));
            const startButtonInfo = startButtons.map(btn => ({
                text: btn.textContent?.trim(),
                disabled: btn.disabled,
                className: btn.className
            })).filter(btn => 
                btn.text?.includes('开始') || btn.text?.includes('🎯') || btn.text?.includes('start')
            );
            
            // 检查玩家状态
            const playerElements = Array.from(document.querySelectorAll('*')).filter(el => 
                el.textContent?.includes('🤖') || el.textContent?.includes('玩家')
            );
            
            const readyElements = Array.from(document.querySelectorAll('*')).filter(el => 
                el.textContent?.includes('已准备') || el.textContent?.includes('✅')
            );
            
            return {
                startButtons: startButtonInfo,
                playerCount: playerElements.length,
                readyCount: readyElements.length,
                url: window.location.href
            };
        });
        
        console.log(`   🎯 开始按钮: ${preStartState.startButtons.length}个`);
        preStartState.startButtons.forEach((btn, i) => {
            console.log(`     ${i+1}. "${btn.text}" (禁用: ${btn.disabled})`);
        });
        console.log(`   👥 玩家: ${preStartState.playerCount}, 准备: ${preStartState.readyCount}`);
        console.log(`   📍 URL: ${preStartState.url}`);
        
        console.log('\\n3️⃣ 尝试开始游戏');
        const startButtonFound = await page.locator('button:has-text("🎯 开始游戏")').count();
        console.log(`   🔍 找到开始游戏按钮: ${startButtonFound}个`);
        
        if (startButtonFound > 0) {
            const buttonState = await page.locator('button:has-text("🎯 开始游戏")').first().evaluate(btn => ({
                disabled: btn.disabled,
                text: btn.textContent,
                className: btn.className
            }));
            
            console.log(`   📋 按钮状态: 禁用=${buttonState.disabled}, 文本="${buttonState.text}"`);
            
            if (!buttonState.disabled) {
                console.log('   ✅ 点击开始游戏按钮...');
                await page.click('button:has-text("🎯 开始游戏")');
                console.log('   ✅ 按钮点击完成，等待响应...');
                
                // 等待并监控变化
                for (let i = 1; i <= 10; i++) {
                    console.log(`   ⏱️ 等待 ${i}/10 秒...`);
                    await page.waitForTimeout(1000);
                    
                    const currentUrl = page.url();
                    if (currentUrl.includes('/game/')) {
                        console.log(`   🎉 成功跳转到游戏页面: ${currentUrl}`);
                        break;
                    }
                    
                    if (i === 10) {
                        console.log(`   ⚠️ 10秒后仍未跳转，当前URL: ${currentUrl}`);
                    }
                }
            } else {
                console.log('   ❌ 开始游戏按钮被禁用');
            }
        } else {
            console.log('   ❌ 未找到开始游戏按钮');
            
            // 列出所有按钮
            const allButtons = await page.evaluate(() => {
                return Array.from(document.querySelectorAll('button')).map(btn => ({
                    text: btn.textContent?.trim(),
                    disabled: btn.disabled
                })).filter(btn => btn.text && btn.text.length > 0);
            });
            
            console.log('   🔍 页面上所有按钮:');
            allButtons.forEach((btn, i) => {
                console.log(`     ${i+1}. "${btn.text}" (禁用: ${btn.disabled})`);
            });
        }
        
        console.log('\\n4️⃣ 检查WebSocket状态');
        const wsState = await page.evaluate(() => {
            const win = window;
            return {
                hasSocket: !!win.gameSocket?.socket,
                isConnected: win.gameSocket?.isConnected,
                socketId: win.gameSocket?.socket?.id,
                hasGameState: !!win.gameSocket?.gameState,
                currentRoom: !!win.gameSocket?.currentRoom
            };
        });
        
        console.log(`   🔌 WebSocket: ${wsState.hasSocket ? '✅ 存在' : '❌ 不存在'}`);
        console.log(`   📡 连接状态: ${wsState.isConnected ? '✅ 已连接' : '❌ 未连接'}`);
        console.log(`   🆔 Socket ID: ${wsState.socketId || 'undefined'}`);
        console.log(`   🎮 gameState: ${wsState.hasGameState ? '✅ 存在' : '❌ 不存在'}`);
        console.log(`   🏠 currentRoom: ${wsState.currentRoom ? '✅ 存在' : '❌ 不存在'}`);
        
        console.log('\\n5️⃣ WebSocket事件总结');
        console.log(`   📊 捕获到 ${wsEvents.length} 个相关事件`);
        if (wsEvents.length > 0) {
            console.log('   🔍 最近的事件:');
            wsEvents.slice(-5).forEach((event, i) => {
                console.log(`     ${i+1}. ${event}`);
            });
        }
        
        const finalUrl = page.url();
        const gameStartSuccess = finalUrl.includes('/game/');
        
        console.log('\\n📊 诊断结果');
        console.log('='.repeat(50));
        console.log(`🎯 游戏启动: ${gameStartSuccess ? '✅ 成功' : '❌ 失败'}`);
        console.log(`📍 最终URL: ${finalUrl}`);
        
        if (!gameStartSuccess) {
            console.log('\\n🔧 可能的问题:');
            if (!wsState.isConnected) console.log('   • WebSocket连接问题');
            if (preStartState.startButtons.length === 0) console.log('   • 开始按钮不存在');
            if (preStartState.startButtons.some(btn => btn.disabled)) console.log('   • 开始按钮被禁用');
            if (wsEvents.length === 0) console.log('   • 没有WebSocket事件响应');
            console.log('   • 可能是后端start_game处理问题');
            console.log('   • 可能是前端路由跳转问题');
        }
        
        console.log('\\n⏳ 保持窗口60秒供调试...');
        await page.waitForTimeout(60000);
        
    } catch (error) {
        console.log(`❌ 诊断失败: ${error.message}`);
        console.error(error);
    } finally {
        await browser.close();
        console.log('\\n🏁 游戏启动诊断结束');
    }
}

gameStartDebug().catch(console.error);