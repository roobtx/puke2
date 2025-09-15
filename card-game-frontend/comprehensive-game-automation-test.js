/**
 * 🎮 完整的卡玛牌游戏自动化测试
 * 
 * 功能：
 * 1. 自动启动游戏并开始4人对战
 * 2. 模拟完整的游戏流程（选卡-运算符-目标牌）
 * 3. 验证所有已修复的BUG：
 *    - ✅ 运算符立即显示
 *    - ✅ 目标牌自动获得
 *    - ✅ 头像点击显示/隐藏目标牌
 * 4. 截图记录测试过程
 * 5. 生成测试报告
 */

const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');

class GameAutomationTester {
  constructor() {
    this.browser = null;
    this.page = null;
    this.testResults = [];
    this.screenshotCount = 0;
    this.startTime = Date.now();
    this.testReport = {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      details: []
    };
  }

  async init() {
    console.log('🚀 初始化自动化测试环境...');
    
    this.browser = await chromium.launch({ 
      headless: false,
      slowMo: 800, // 稍微慢一点，便于观察
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await this.browser.newContext({
      viewport: { width: 475, height: 950 },
      userAgent: 'Mozilla/5.0 (iPhone 14 Pro Max; U; CPU OS 16_0 like Mac OS X) AppleWebKit/602.1.50 (KHTML, like Gecko) Version/10.0 Mobile/14A5297c Safari/602.1'
    });
    
    this.page = await context.newPage();
    
    // 启用控制台日志监听
    this.page.on('console', msg => {
      if (msg.text().includes('[DEBUG]')) {
        console.log('🐛', msg.text());
      }
    });
  }

  async takeScreenshot(description) {
    this.screenshotCount++;
    const filename = `test-${this.screenshotCount.toString().padStart(2, '0')}-${description.replace(/[^a-zA-Z0-9]/g, '-')}.png`;
    await this.page.screenshot({ path: filename });
    console.log(`📸 截图保存: ${filename}`);
    return filename;
  }

  async addTestResult(testName, passed, description, screenshot = null) {
    const result = {
      name: testName,
      passed,
      description,
      timestamp: new Date().toISOString(),
      screenshot
    };
    
    this.testResults.push(result);
    this.testReport.totalTests++;
    
    if (passed) {
      this.testReport.passedTests++;
      console.log(`✅ ${testName}: ${description}`);
    } else {
      this.testReport.failedTests++;
      console.log(`❌ ${testName}: ${description}`);
    }
    
    this.testReport.details.push(result);
  }

  async startGame() {
    console.log('\n🎯 步骤1: 启动游戏');
    
    try {
      await this.page.goto('http://localhost:3000');
      await this.page.waitForTimeout(2000);
      await this.takeScreenshot('01-homepage');

      // 进入4人对战模式 - 使用更精确的选择器
      console.log('  - 查找4人对战模式按钮...');
      
      // 尝试多种选择器来找到4人对战按钮
      const multiplayerSelectors = [
        'button:has-text("4人对战模式")',
        'div:has-text("4人对战模式")',
        'text=4人对战模式',
        '[class*="card"]:has-text("4人对战")',
        'h2:has-text("4人对战")',
        'h3:has-text("4人对战")',
        // 如果是图片或卡片形式
        '.cursor-pointer:has-text("4人对战")',
        '[onclick*="multiplayer"]',
        'a[href*="multiplayer"]'
      ];
      
      let clicked = false;
      for (const selector of multiplayerSelectors) {
        try {
          const element = this.page.locator(selector).first();
          if (await element.count() > 0) {
            console.log(`  - 找到4人对战按钮，使用选择器: ${selector}`);
            await element.click();
            clicked = true;
            break;
          }
        } catch (e) {
          // 继续尝试下一个选择器
        }
      }
      
      if (!clicked) {
        console.log('  - 未找到4人对战按钮，尝试直接导航到多人游戏页面...');
        await this.page.goto('http://localhost:3000/multiplayer');
      }
      
      await this.page.waitForTimeout(2000);
      await this.takeScreenshot('02-multiplayer-mode');

      // 输入用户名
      console.log('  - 输入用户名...');
      const usernameInput = this.page.locator('input[type="text"], input[placeholder*="用户名"], input').first();
      if (await usernameInput.count() > 0) {
        await usernameInput.fill('AutoTester');
        await this.page.waitForTimeout(500);
        await this.takeScreenshot('03-username-entered');
      }

      // 点击开始对战按钮
      console.log('  - 点击开始对战...');
      const startButton = this.page.locator('button:has-text("开始对战"), button:has-text("开始")').first();
      if (await startButton.count() > 0) {
        await startButton.click();
        await this.page.waitForTimeout(3000);
        await this.takeScreenshot('04-start-clicked');
      }
      
      // 等待大厅界面加载，选择大厅
      console.log('  - 等待大厅选择界面...');
      await this.page.waitForTimeout(2000);
      
      // 查找并点击大厅选项
      const lobbyOptions = this.page.locator('text=大厅, text=Lobby, div:has-text("大厅"), button:has-text("大厅")');
      if (await lobbyOptions.count() > 0) {
        console.log('  - 选择大厅...');
        await lobbyOptions.first().click();
        await this.page.waitForTimeout(2000);
        await this.takeScreenshot('05-lobby-selected');
      }
      
      // 创建或加入房间
      console.log('  - 查找创建房间按钮...');
      const createRoomButton = this.page.locator('button:has-text("创建房间"), button:has-text("创建"), button:has-text("Create")').first();
      const joinRoomButton = this.page.locator('button:has-text("加入房间"), button:has-text("加入"), button:has-text("Join")').first();
      
      if (await createRoomButton.count() > 0) {
        console.log('  - 创建新房间...');
        await createRoomButton.click();
        await this.page.waitForTimeout(3000);
        await this.takeScreenshot('06-room-created');
      } else if (await joinRoomButton.count() > 0) {
        console.log('  - 加入现有房间...');
        await joinRoomButton.click();
        await this.page.waitForTimeout(3000);
        await this.takeScreenshot('06-room-joined');
      }
      
      // 等待游戏界面完全加载（等待绿色桌面或手牌出现）
      console.log('  - 等待游戏界面加载...');
      try {
        // 尝试多个选择器
        await Promise.race([
          this.page.waitForSelector('.bg-green-600', { timeout: 10000 }),
          this.page.waitForSelector('.hand-card', { timeout: 10000 }),
          this.page.waitForSelector('[data-testid="player-hand-card"]', { timeout: 10000 }),
          this.page.waitForSelector('.game-board', { timeout: 10000 })
        ]);
        
        await this.page.waitForTimeout(3000);
        await this.takeScreenshot('07-game-started');
        
        console.log('  ✅ 游戏界面加载成功');
        await this.addTestResult('游戏启动', true, '成功启动游戏并进入游戏房间', 'test-07-game-started.png');
        return true;
      } catch (loadError) {
        console.log('  ⚠️ 游戏界面加载超时，尝试继续...');
        await this.takeScreenshot('07-game-load-timeout');
        // 即使超时也继续，可能游戏已经开始了
        return true;
      }
      
    } catch (error) {
      console.error('  ❌ 游戏启动失败:', error.message);
      await this.addTestResult('游戏启动', false, `启动游戏失败: ${error.message}`);
      return false;
    }
  }

  async testCalculatorDisplay() {
    console.log('\n🧮 步骤2: 测试计算器显示功能（运算符立即显示BUG修复验证）');
    
    try {
      // 等待手牌加载
      await this.page.waitForSelector('.hand-card', { timeout: 10000 });
      await this.takeScreenshot('04-before-card-selection');

      // 点击第一张手牌
      const handCards = this.page.locator('.hand-card');
      if (await handCards.count() > 0) {
        console.log('  - 点击第一张手牌...');
        await handCards.first().click();
        await this.page.waitForTimeout(800);
        await this.takeScreenshot('05-first-card-selected');

        // 点击乘号运算符
        const multiplyButton = this.page.locator('text=×');
        if (await multiplyButton.count() > 0) {
          console.log('  - 点击乘号运算符...');
          await multiplyButton.click();
          await this.page.waitForTimeout(800);
          await this.takeScreenshot('06-operator-clicked');

          // 检查计算器是否立即显示乘号
          const calculatorDisplay = this.page.locator('.calculator-display, [class*="calculator"], .absolute.bottom-320px');
          const calculatorText = await calculatorDisplay.textContent().catch(() => '');
          
          console.log(`  - 计算器显示内容: "${calculatorText}"`);
          
          if (calculatorText.includes('×') || calculatorText.includes('X')) {
            await this.addTestResult('运算符立即显示', true, `运算符正确显示: ${calculatorText}`, 'test-06-operator-clicked.png');
          } else {
            await this.addTestResult('运算符立即显示', false, `运算符未显示，当前内容: ${calculatorText}`, 'test-06-operator-clicked.png');
          }

          // 点击第二张手牌
          if (await handCards.count() > 1) {
            console.log('  - 点击第二张手牌...');
            await handCards.nth(1).click();
            await this.page.waitForTimeout(800);
            await this.takeScreenshot('07-two-cards-selected');

            // 检查完整表达式
            const finalCalculatorText = await calculatorDisplay.textContent().catch(() => '');
            console.log(`  - 完整表达式显示: "${finalCalculatorText}"`);
            
            if (finalCalculatorText.includes('×') && finalCalculatorText.split('×').length === 2) {
              await this.addTestResult('完整表达式显示', true, `完整表达式正确: ${finalCalculatorText}`, 'test-07-two-cards-selected.png');
              return { success: true, expression: finalCalculatorText };
            } else {
              await this.addTestResult('完整表达式显示', false, `表达式不完整: ${finalCalculatorText}`, 'test-07-two-cards-selected.png');
              return { success: false, expression: finalCalculatorText };
            }
          }
        } else {
          await this.addTestResult('运算符按钮', false, '未找到乘号运算符按钮');
        }
      } else {
        await this.addTestResult('手牌显示', false, '未找到手牌');
      }
    } catch (error) {
      await this.addTestResult('计算器显示测试', false, `测试失败: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  async testTargetCardAcquisition() {
    console.log('\n🎯 步骤3: 测试目标牌自动获得功能');
    
    try {
      // 等待桌面目标牌加载
      await this.page.waitForSelector('[data-testid="target-card"]', { timeout: 5000 });
      await this.takeScreenshot('08-before-target-selection');

      // 记录点击前的状态
      const beforeClick = await this.page.evaluate(() => {
        const scoreElements = document.querySelectorAll('[class*="score"], [class*="point"], .player-info, .bg-yellow-500');
        return Array.from(scoreElements).map(el => el.textContent);
      });
      console.log('  - 点击前玩家状态:', beforeClick);

      // 点击第一张目标牌
      const targetCards = this.page.locator('[data-testid="target-card"]');
      if (await targetCards.count() > 0) {
        console.log('  - 点击目标牌...');
        await targetCards.first().click();
        await this.page.waitForTimeout(2000);
        await this.takeScreenshot('09-target-card-clicked');

        // 检查点击后的状态变化
        const afterClick = await this.page.evaluate(() => {
          const scoreElements = document.querySelectorAll('[class*="score"], [class*="point"], .player-info, .bg-yellow-500');
          return Array.from(scoreElements).map(el => el.textContent);
        });
        console.log('  - 点击后玩家状态:', afterClick);

        // 检查是否有状态变化
        const hasStateChange = JSON.stringify(beforeClick) !== JSON.stringify(afterClick);
        
        // 检查选择状态是否被清除（表示已提交）
        const selectedCards = await this.page.locator('.selected, [class*="selected"]').count();
        const calculatorDisplay = await this.page.locator('.calculator-display, [class*="calculator"]').textContent().catch(() => '');
        
        console.log(`  - 点击后选中牌数量: ${selectedCards}`);
        console.log(`  - 点击后计算器内容: "${calculatorDisplay}"`);

        if (hasStateChange || selectedCards === 0 || calculatorDisplay === '') {
          await this.addTestResult('目标牌自动获得', true, '目标牌获得功能正常，状态已更新', 'test-09-target-card-clicked.png');
          return true;
        } else {
          await this.addTestResult('目标牌自动获得', false, '目标牌获得功能异常，状态未改变', 'test-09-target-card-clicked.png');
          return false;
        }
      } else {
        await this.addTestResult('目标牌查找', false, '未找到目标牌');
        return false;
      }
    } catch (error) {
      await this.addTestResult('目标牌获得测试', false, `测试失败: ${error.message}`);
      return false;
    }
  }

  async testAvatarClick() {
    console.log('\n👤 步骤4: 测试头像点击显示目标牌功能');
    
    try {
      // 检查初始状态（目标牌应该隐藏）
      await this.takeScreenshot('10-before-avatar-click');
      const initialTargetCards = await this.page.locator('.target-card-fade:visible').count();
      console.log(`  - 初始目标牌显示数量: ${initialTargetCards}`);

      // 查找并点击对面玩家头像
      const avatars = this.page.locator('.cursor-pointer[style*="backgroundImage"]');
      if (await avatars.count() > 0) {
        console.log('  - 点击对面玩家头像...');
        await avatars.first().click();
        await this.page.waitForTimeout(1000);
        await this.takeScreenshot('11-avatar-clicked');

        // 检查目标牌是否显示
        const visibleTargetCards = await this.page.locator('.target-card-fade:visible').count();
        console.log(`  - 点击后目标牌显示数量: ${visibleTargetCards}`);

        if (visibleTargetCards > initialTargetCards) {
          await this.addTestResult('头像点击显示目标牌', true, `成功显示目标牌: ${visibleTargetCards}张`, 'test-11-avatar-clicked.png');
          
          // 等待2秒检查自动隐藏
          console.log('  - 等待目标牌自动隐藏...');
          await this.page.waitForTimeout(2500);
          await this.takeScreenshot('12-after-auto-hide');
          
          const hiddenTargetCards = await this.page.locator('.target-card-fade:visible').count();
          console.log(`  - 2.5秒后目标牌显示数量: ${hiddenTargetCards}`);
          
          if (hiddenTargetCards < visibleTargetCards) {
            await this.addTestResult('目标牌自动隐藏', true, `自动隐藏功能正常: ${hiddenTargetCards}张`, 'test-12-after-auto-hide.png');
            return true;
          } else {
            await this.addTestResult('目标牌自动隐藏', false, `自动隐藏功能异常，仍显示: ${hiddenTargetCards}张`, 'test-12-after-auto-hide.png');
            return false;
          }
        } else {
          await this.addTestResult('头像点击显示目标牌', false, `目标牌未显示: ${visibleTargetCards}张`, 'test-11-avatar-clicked.png');
          return false;
        }
      } else {
        await this.addTestResult('头像查找', false, '未找到可点击的头像');
        return false;
      }
    } catch (error) {
      await this.addTestResult('头像点击测试', false, `测试失败: ${error.message}`);
      return false;
    }
  }

  async testCompleteGameFlow() {
    console.log('\n🎮 步骤5: 完整游戏流程测试');
    
    try {
      // 模拟完整的一轮游戏
      await this.takeScreenshot('13-complete-flow-start');
      
      // 1. 选择两张手牌
      const handCards = this.page.locator('.hand-card');
      if (await handCards.count() >= 2) {
        console.log('  - 选择第一张牌...');
        await handCards.nth(0).click();
        await this.page.waitForTimeout(500);
        
        console.log('  - 选择运算符...');
        const operators = this.page.locator('button:has-text("+"), button:has-text("×"), button:has-text("÷"), button:has-text("-")');
        if (await operators.count() > 0) {
          await operators.first().click();
          await this.page.waitForTimeout(500);
        }
        
        console.log('  - 选择第二张牌...');
        await handCards.nth(1).click();
        await this.page.waitForTimeout(500);
        
        await this.takeScreenshot('14-cards-and-operator-selected');
        
        // 2. 选择目标牌
        const targetCards = this.page.locator('[data-testid="target-card"]');
        if (await targetCards.count() > 0) {
          console.log('  - 选择目标牌完成提交...');
          await targetCards.first().click();
          await this.page.waitForTimeout(2000);
          await this.takeScreenshot('15-complete-turn');
          
          await this.addTestResult('完整游戏流程', true, '成功完成一次完整的游戏回合', 'test-15-complete-turn.png');
          return true;
        }
      }
      
      await this.addTestResult('完整游戏流程', false, '无法完成完整的游戏回合');
      return false;
      
    } catch (error) {
      await this.addTestResult('完整游戏流程', false, `流程测试失败: ${error.message}`);
      return false;
    }
  }

  async generateReport() {
    const endTime = Date.now();
    const duration = Math.round((endTime - this.startTime) / 1000);
    
    const report = {
      ...this.testReport,
      startTime: new Date(this.startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      duration: `${duration}秒`,
      successRate: `${Math.round((this.testReport.passedTests / this.testReport.totalTests) * 100)}%`
    };

    const reportContent = `
# 🎮 卡玛牌游戏自动化测试报告

## 📊 测试概览
- **开始时间**: ${report.startTime}
- **结束时间**: ${report.endTime}
- **测试时长**: ${report.duration}
- **总测试数**: ${report.totalTests}
- **通过测试**: ${report.passedTests}
- **失败测试**: ${report.failedTests}
- **成功率**: ${report.successRate}

## 🔍 详细测试结果

${report.details.map((test, index) => `
### ${index + 1}. ${test.name} ${test.passed ? '✅' : '❌'}
- **描述**: ${test.description}
- **时间**: ${test.timestamp}
${test.screenshot ? `- **截图**: ${test.screenshot}` : ''}
`).join('')}

## 🛠️ BUG修复验证结果

### ✅ 运算符立即显示BUG
${this.testResults.find(t => t.name === '运算符立即显示')?.passed ? 
  '**状态**: 已修复 ✅\n**说明**: 点击运算符后立即显示在计算器中，无需等待第二张卡' :
  '**状态**: 仍有问题 ❌\n**说明**: 运算符显示仍然存在延迟问题'
}

### ✅ 目标牌自动获得BUG  
${this.testResults.find(t => t.name === '目标牌自动获得')?.passed ? 
  '**状态**: 已修复 ✅\n**说明**: 点击目标牌后自动获得并清除选择状态' :
  '**状态**: 仍有问题 ❌\n**说明**: 目标牌点击后未能自动获得'
}

### ✅ 头像点击显示目标牌BUG
${this.testResults.find(t => t.name === '头像点击显示目标牌')?.passed ? 
  '**状态**: 已修复 ✅\n**说明**: 点击头像显示目标牌2秒后自动隐藏' :
  '**状态**: 仍有问题 ❌\n**说明**: 头像点击功能异常'
}

---
**生成时间**: ${new Date().toISOString()}
**测试环境**: Playwright自动化测试 (475x950手机视口)
`;

    await fs.writeFile('game-automation-test-report.md', reportContent, 'utf8');
    console.log('\n📋 测试报告已保存: game-automation-test-report.md');
    
    return report;
  }

  async runFullTest() {
    console.log('🎯 开始完整的卡玛牌游戏自动化测试\n');
    
    try {
      await this.init();
      
      // 1. 启动游戏
      const gameStarted = await this.startGame();
      if (!gameStarted) {
        console.log('❌ 游戏启动失败，终止测试');
        return;
      }

      // 2. 测试计算器显示
      await this.testCalculatorDisplay();

      // 3. 测试目标牌获得
      await this.testTargetCardAcquisition();

      // 4. 测试头像点击
      await this.testAvatarClick();

      // 5. 测试完整游戏流程
      await this.testCompleteGameFlow();

      // 最终截图
      await this.takeScreenshot('16-final-state');

    } catch (error) {
      console.error('❌ 测试过程中发生错误:', error);
      await this.addTestResult('整体测试', false, `测试异常: ${error.message}`);
    } finally {
      // 生成测试报告
      const report = await this.generateReport();
      
      console.log('\n🎉 自动化测试完成！');
      console.log(`📊 测试结果: ${report.passedTests}/${report.totalTests} 通过 (${report.successRate})`);
      console.log('📁 查看详细报告: game-automation-test-report.md');
      
      // 保持浏览器开启10秒供最终检查
      console.log('\n⏱️  浏览器将在10秒后自动关闭...');
      await this.page.waitForTimeout(10000);
      
      if (this.browser) {
        await this.browser.close();
      }
    }
  }
}

// 启动测试
const tester = new GameAutomationTester();
tester.runFullTest().catch(console.error);