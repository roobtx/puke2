/**
 * Simple manual test for stacking cards
 * Opens browser and waits for manual testing
 */

const { chromium } = require('playwright');

async function simpleStackingTest() {
  console.log('🧪 Opening browser for manual stacking test\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    slowMo: 500
  });
  
  const context = await browser.newContext({
    viewport: { width: 475, height: 950 }
  });
  
  const page = await context.newPage();
  
  console.log('📍 Navigate to http://localhost:3001');
  console.log('📝 Manual test steps:');
  console.log('   1. Click "开始对战" to enter multiplayer');
  console.log('   2. Enter a username and create room');
  console.log('   3. Add 3 AI players');
  console.log('   4. Start the game');
  console.log('   5. When cards stack (>=5), try clicking them');
  console.log('   6. Verify cards can be selected in stacking mode\n');
  
  try {
    await page.goto('http://localhost:3001');
    console.log('✅ Page loaded');
    console.log('⏳ Browser will stay open for manual testing...');
    console.log('   Close the browser window when done.\n');
    
    // Keep browser open
    await page.waitForTimeout(300000); // 5 minutes
  } catch (error) {
    if (!error.message.includes('closed')) {
      console.error('Error:', error.message);
    }
  }
  
  console.log('👋 Test ended');
  process.exit(0);
}

simpleStackingTest();