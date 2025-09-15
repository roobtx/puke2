/**
 * Direct test for stacking tool cards click functionality
 * Tests that cards in stacking mode (>=5 cards) can be clicked
 */

const { chromium } = require('playwright');

async function testStackingClick() {
  console.log('🧪 Testing stacking tool cards click functionality\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 1000,
    args: ['--no-sandbox']
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 },
    userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max) Mobile'
  });
  
  const page = await context.newPage();
  
  try {
    console.log('📍 Navigating to game page...');
    await page.goto('http://localhost:3001');
    await page.waitForTimeout(2000);
    
    console.log('🎮 Starting multiplayer game...');
    // Click on multiplayer link
    const multiplayerLink = page.locator('a[href="/multiplayer"]').first();
    if (await multiplayerLink.isVisible()) {
      await multiplayerLink.click();
    } else {
      await page.goto('http://localhost:3001/multiplayer');
    }
    await page.waitForTimeout(2000);
    
    // Enter username
    console.log('👤 Entering username...');
    const usernameInput = page.locator('input[placeholder*="输入昵称"]').first();
    if (await usernameInput.isVisible()) {
      await usernameInput.fill('TestPlayer');
      await page.waitForTimeout(500);
      
      // Click create room
      const createButton = page.locator('button:has-text("创建房间")').first();
      if (await createButton.isVisible()) {
        await createButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Add AI players
    console.log('🤖 Adding AI players...');
    for (let i = 0; i < 3; i++) {
      const addAIButton = page.locator('button:has-text("添加AI玩家")').first();
      if (await addAIButton.isVisible()) {
        await addAIButton.click();
        await page.waitForTimeout(500);
      }
    }
    
    // Start game
    console.log('🚀 Starting game...');
    const startButton = page.locator('button:has-text("开始游戏")').first();
    if (await startButton.isVisible()) {
      await startButton.click();
      await page.waitForTimeout(3000);
    }
    
    // Wait for game to load and cards to be dealt
    console.log('⏳ Waiting for cards to be dealt...');
    await page.waitForTimeout(5000);
    
    // Check if we have tool cards on table (stacking mode)
    console.log('🔍 Checking for stacking mode...');
    const toolCards = page.locator('[data-testid="table-tool-card"]');
    const cardCount = await toolCards.count();
    console.log(`  Found ${cardCount} tool cards on table`);
    
    if (cardCount >= 5) {
      console.log('✅ Stacking mode detected (>= 5 cards)');
      
      // Try to click on different cards
      console.log('🖱️ Testing clicks on stacked cards...');
      
      for (let i = 0; i < Math.min(3, cardCount); i++) {
        console.log(`  Clicking card ${i + 1}...`);
        const card = toolCards.nth(i);
        
        // Check if card is visible and clickable
        const isVisible = await card.isVisible();
        console.log(`    Card ${i + 1} visible: ${isVisible}`);
        
        if (isVisible) {
          try {
            await card.click({ force: false });
            console.log(`    ✅ Card ${i + 1} clicked successfully`);
            await page.waitForTimeout(1000);
            
            // Check if card is selected (has selection styling)
            const hasSelection = await card.evaluate(el => {
              return el.classList.contains('ring-3') || 
                     el.classList.contains('scale-105') ||
                     el.style.transform.includes('scale(1');
            });
            console.log(`    Card ${i + 1} selected: ${hasSelection}`);
          } catch (error) {
            console.log(`    ❌ Failed to click card ${i + 1}: ${error.message}`);
          }
        }
      }
      
      console.log('\n✅ Stacking click test completed');
    } else {
      console.log('⚠️ Not in stacking mode (< 5 cards), cannot test stacking clicks');
    }
    
    // Keep browser open for manual verification
    console.log('\n⏸️ Test complete. Browser will stay open for 10 seconds...');
    await page.waitForTimeout(10000);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    await page.screenshot({ path: 'stacking-error.png' });
  } finally {
    await browser.close();
    console.log('👋 Test ended');
  }
}

// Run the test
testStackingClick().catch(console.error);