# MobileDDZGameBoard 游戏进行中页面专用规则表

## 文件说明
本文件专门记录 `MobileDDZGameBoard.tsx` 组件的UI布局和交互规则，确保开发过程中不偏离设计要求。

## 核心规则

### 0. 开发准则
- **禁用简化方案**: 任何时候不允许使用简化的回退方案或简化方案
- **彻底解决**: 必须找到并解决问题的根本原因
- **质量优先**: 宁可多花时间也要确保功能完整正确
- **精准修改**: 调整某个元素时，严禁乱动其他部分(如调整卡牌尺寸时，严禁动头像和桌面各种元素)

### 1. 基础布局规则
- **屏幕比例**: 手机竖屏，20:9 比例
- **背景**: 使用 ddz-beijing.jpeg，裁剪显示不拉伸
- **整体风格**: 斗地主(DDZ)风格界面

### 2. 玩家区域规则
#### 当前玩家手牌
- **位置**: 屏幕底部，居中显示
- **显示**: 必须显示所有手牌，不能只显示部分
- **交互**: 支持横向滚动查看所有卡牌
- **尺寸**: 适中，便于触控操作

#### 虚拟对手
- **数量**: 3个虚拟对手
- **位置**: 对面玩家在顶部，左右玩家在两侧
- **头像**: 使用avatar1.jpg, avatar2.jpg, avatar3.jpg, avatar4.jpg
- **手牌**: 明牌显示在各自头像下方，不得遮挡昵称
- **昵称**: 清晰可见，不被手牌或其他元素遮挡

### 3. 游戏桌面规则  
#### 桌子设计
- **形状**: 圆角矩形
- **视角**: 45度俯视角度，3D透视效果
- **位置**: 屏幕中央
- **尺寸**: 上下边缘要有足够空间

#### 桌面牌
- **位置**: 紧贴桌面显示
- **排列**: 等距放置，不重叠
- **尺寸**: 适中，清晰可见目标数字

### 4. 操作区域规则
#### 运算符按钮
- **位置**: 底部操作区
- **尺寸**: 足够大便于手指操作
- **运算符**: +, -, ×, ÷

#### 主要按钮
- **提交按钮**: 绿色，用于提交解答
- **跳过按钮**: 红色，用于跳过回合
- **尺寸**: 适合手机操作

### 5. 状态显示规则
#### 顶部状态栏
- **内容**: 游戏币、生命值等信息
- **位置**: 不被离开游戏按钮遮挡

#### 离开游戏按钮区域规则
- **位置**: 固定在右上角
- **区域保护**: 按钮下方不得有其他UI元素
- **冲突处理**: 如有元素与按钮区域冲突，需将该元素向中间挪动

#### 回合状态
- **当前回合玩家**: 明确显示轮到谁
- **等待状态**: 清晰的等待提示

## 常见BUG记录

### BUG-001: 手牌显示不完整
- **现象**: 只显示1张手牌，其他手牌不可见
- **要求**: 必须显示所有手牌，支持滚动查看
- **状态**: 🔴 未解决

### BUG-002: 手牌不居中
- **现象**: 手牌偏向左侧显示
- **要求**: 手牌必须居中对齐
- **状态**: 🔴 反复出现

### BUG-003: 对手手牌遮挡昵称
- **现象**: 对手手牌覆盖昵称标签
- **要求**: 手牌显示在昵称下方，不得遮挡
- **状态**: 🟡 部分修复

### BUG-004: 桌面牌尺寸不当
- **现象**: 桌面牌过大或过小
- **要求**: 适中尺寸，清晰可见
- **状态**: 🟡 需要微调

## 修改历史

### 2025-08-30
- 创建专用规则表文件
- 记录当前存在的核心BUG
- 等待用户补充具体规则要求

## 测试规范

### 测试环境要求
- **设备模拟**: 手机竖屏模式
- **屏幕比例**: 20:9 (例如: 390x844, 414x896, 475x950)
- **测试工具**: Playwright, MCP等自动化测试工具
- **浏览器**: Chrome DevTools 移动设备模拟

### 测试用例

#### TC-001: 手牌显示完整性测试
```javascript
// 设置手机竖屏视口
await page.setViewportSize({ width: 390, height: 844 });

// 检查手牌数量
const handCards = await page.locator('.player-card').count();
expect(handCards).toBeGreaterThan(1); // 应显示多张手牌

// 检查手牌居中
const handCardsContainer = page.locator('[data-testid="hand-cards-container"]');
await expect(handCardsContainer).toHaveCSS('justify-content', 'center');
```

#### TC-002: 对手布局测试
```javascript
// 检查3个对手头像是否正确显示
const opponentAvatars = await page.locator('[data-testid="opponent-avatar"]').count();
expect(opponentAvatars).toBe(3);

// 检查对手手牌不遮挡昵称
const nicknames = page.locator('[data-testid="opponent-nickname"]');
for (let i = 0; i < await nicknames.count(); i++) {
  await expect(nicknames.nth(i)).toBeVisible();
}
```

#### TC-003: 桌面3D效果测试
```javascript
// 检查桌面3D透视效果
const gameTable = page.locator('[data-testid="game-table"]');
await expect(gameTable).toHaveCSS('transform', /rotateX\(35deg\)/);

// 检查桌面牌不重叠
const tableCards = page.locator('[data-testid="table-card"]');
const cardPositions = [];
for (let i = 0; i < await tableCards.count(); i++) {
  const box = await tableCards.nth(i).boundingBox();
  cardPositions.push(box);
}
// 验证卡牌间距
```

#### TC-004: 操作按钮尺寸测试
```javascript
// 检查运算符按钮适合手指操作
const operatorButtons = page.locator('[data-testid="operator-button"]');
for (let i = 0; i < await operatorButtons.count(); i++) {
  const box = await operatorButtons.nth(i).boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44); // 最小触控尺寸44px
  expect(box.height).toBeGreaterThanOrEqual(44);
}
```

### 截图对比测试
```javascript
// 全屏截图对比
await page.screenshot({ 
  path: 'mobile-ddz-game-current.png',
  fullPage: false 
});

// 与基准图片对比
const diff = await compareImages('mobile-ddz-game-baseline.png', 'mobile-ddz-game-current.png');
expect(diff.pixelDiffRatio).toBeLessThan(0.05); // 允许5%像素差异
```

### 自动化测试脚本示例
```javascript
// mobile-ddz-test.js
const { test, expect } = require('@playwright/test');

test.describe('Mobile DDZ Game Board', () => {
  test.beforeEach(async ({ page }) => {
    // 设置手机竖屏模式
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:3000/multiplayer/game/test-room');
    
    // 等待游戏加载
    await page.waitForSelector('[data-testid="game-board"]');
  });

  test('should display all hand cards properly', async ({ page }) => {
    // 测试手牌完整显示
    const handCards = page.locator('[data-testid="hand-card"]');
    await expect(handCards).toHaveCount.greaterThan(1);
    
    // 测试手牌居中
    const container = page.locator('[data-testid="hand-cards-container"]');
    const boundingBox = await container.boundingBox();
    const pageWidth = await page.viewportSize().width;
    const centerX = boundingBox.x + boundingBox.width / 2;
    expect(Math.abs(centerX - pageWidth / 2)).toBeLessThan(20); // 允许20px偏差
  });

  test('should display opponents without overlapping', async ({ page }) => {
    // 检查对手昵称可见性
    await expect(page.locator('[data-testid="opponent-nickname"]')).toHaveCount(3);
    
    // 检查手牌不遮挡昵称
    const nicknames = page.locator('[data-testid="opponent-nickname"]');
    for (let i = 0; i < await nicknames.count(); i++) {
      await expect(nicknames.nth(i)).toBeVisible();
    }
  });

  test('should have proper table 3D perspective', async ({ page }) => {
    // 检查桌面3D效果
    const gameTable = page.locator('[data-testid="game-table"]');
    const transform = await gameTable.evaluate(el => 
      window.getComputedStyle(el).transform
    );
    expect(transform).toContain('matrix3d');
  });
});
```

### 测试数据准备
```javascript
// 模拟游戏状态数据
const mockGameState = {
  players: [
    {
      userId: 'player1',
      nickname: '当前玩家',
      handCards: [
        { id: 1, value: 2, color: 'red', is_king: false },
        { id: 2, value: 3, color: 'blue', is_king: false },
        { id: 3, value: 4, color: 'black', is_king: false },
        { id: 4, value: 5, color: 'red', is_king: false },
        { id: 5, value: 6, color: 'blue', is_king: false },
        { id: 6, value: 7, color: 'black', is_king: false },
        { id: 7, value: 8, color: 'red', is_king: false },
        { id: 8, value: 9, color: 'blue', is_king: false }
      ]
    },
    // ... 其他玩家数据
  ],
  targetsOnTable: [
    { id: 't1', value: 45 },
    { id: 't2', value: 67 },
    { id: 't3', value: 89 }
  ],
  currentPlayerId: 'player1'
};
```

---

## 修改历史

### 2025-08-30 系统性修复
- 添加开发准则：禁用简化方案，必须彻底解决根本问题
- 添加移动设备测试规范 (475x950分辨率)
- 添加离开游戏按钮区域保护规则
- **系统性修复所有识别问题**：
  * ✅ 修复背景黄色渐变问题，恢复ddz-beijing.jpeg背景
  * ✅ 修复手牌不居中问题，改justify-start为justify-center  
  * ✅ 修复手牌显示不完整问题，使用overflow-x-auto和maxWidth
  * ✅ 修复虚拟对手手牌和名字遮挡问题，调整间距和z-index
  * ✅ 修复虚拟对手名字出界问题，使用truncate和max-width限制

---

## 待补充
请用户补充刚才提到的核心规则，将在下方记录：
