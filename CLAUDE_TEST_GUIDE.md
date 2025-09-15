# 🤖 Claude自动化测试启动指南

## ⚠️ 重要提醒
**这是给Claude自己看的内部文档，用于正确启动自动化测试，避免重复错误路径**

## 📋 测试前检查清单

### 1. 环境确认
- **操作系统**: Windows 11
- **Shell**: PowerShell（但实际执行环境可能是WSL）
- **工作目录**: C:\Puke2
- **Node.js**: 必须已安装

### 2. 端口分配
```
前端: 3001 (不是3000!)
后端API: 3002
WebSocket: 3003
测试前端: 3005 (如需要)
测试后端: 3004 (如需要)
```

## 🚀 正确的测试启动流程

### Step 1: 启动后端服务
```bash
# 在后台启动后端
cd card-game-backend && npm run dev
# 使用 run_in_background: true
```

### Step 2: 启动WebSocket服务
```bash
# 必须启动！否则会显示"正在连接服务器"
cd card-game-backend && npm run websocket
# 使用 run_in_background: true
```

### Step 3: 启动前端服务
```bash
# 注意是端口3001，不是3000
cd card-game-frontend && npm run dev -- -p 3001
# 使用 run_in_background: true
```

### Step 4: 等待服务启动
```bash
# 等待5-10秒确保所有服务完全启动
sleep 5
```

### Step 5: 运行测试
```bash
# 使用node直接运行，不要用npx playwright test
node intelligent-game-test.js
```

## ❌ 常见错误和解决方案

### 错误1: "No tests found"
**原因**: 使用了`npx playwright test intelligent-game-test.js`
**解决**: 使用`node intelligent-game-test.js`

### 错误2: "正在连接服务器"
**原因**: WebSocket服务未启动
**解决**: 运行`cd card-game-backend && npm run websocket`

### 错误3: 端口3000拒绝连接
**原因**: 前端默认端口已改为3001
**解决**:
- 启动时使用`npm run dev -- -p 3001`
- 测试脚本中URL使用`http://localhost:3001`

### 错误4: 按钮被禁用无法点击
**原因**: 测试脚本尝试输入房间号
**解决**: 不需要输入房间号，直接点击"创建房间"按钮

### 错误5: 环境识别错误
**原因**: 系统忘记Windows环境
**解决**: 记住当前是Windows 11系统，但实际bash可能在WSL中

## 📝 测试脚本关键配置

### intelligent-game-test.js配置要点
```javascript
// 正确的URL
await page.goto('http://localhost:3001');

// 不需要输入房间号，直接创建
const createBtn = await page.$('button:has-text("创建房间")');
await createBtn.click();

// 视口设置
viewport: { width: 475, height: 950 }
```

## 🔍 测试验证要点

### 必须验证的功能
1. **游戏启动**: 能否正常进入游戏
2. **倒计时显示**: 所有玩家头像都应显示倒计时
3. **工具牌布局**: 超过4张时应为2行布局
4. **括号功能**: 点击括号后计算器应立即显示
5. **音效播放**: 括号等操作应有对应音效

### 验证方法
- **不允许简化**: 必须真实点击网页元素
- **不允许猜测**: 必须检查实际DOM变化
- **不允许跳过**: 发现问题必须记录

## 📊 测试结果判定

### 成功标准
- ✅ 游戏能够完整运行10轮
- ✅ 工具牌能够正常点击
- ✅ 计算器实时更新显示
- ✅ 倒计时正常工作
- ✅ 无JavaScript错误

### 失败处理
- 记录具体错误信息
- 截图保存当前状态
- 不要标记任务完成
- 需要修复后重新测试

## 🎯 快速启动命令序列

```bash
# 完整启动序列（复制使用）
# 1. 启动后端
cd card-game-backend && npm run dev  # run_in_background: true

# 2. 启动WebSocket
cd card-game-backend && npm run websocket  # run_in_background: true

# 3. 启动前端
cd card-game-frontend && npm run dev -- -p 3001  # run_in_background: true

# 4. 等待
sleep 5

# 5. 运行测试
node intelligent-game-test.js
```

## 📌 核心规则提醒

1. **任务完成标准**: 必须通过自动化测试验证
2. **测试方式**: 必须使用真实网页点击
3. **错误处理**: 不允许简化或回退
4. **文档记录**: 保存所有用户对话和时间戳
5. **脚本管理**: 不创建新测试脚本（除非用户要求）

## 🔧 调试技巧

### 查看服务状态
```bash
# 查看后端输出
BashOutput bash_id: <backend_id>

# 查看前端输出
BashOutput bash_id: <frontend_id>

# 查看WebSocket输出
BashOutput bash_id: <websocket_id>
```

### 检查端口占用
```bash
# Windows PowerShell命令（可能不可用）
netstat -ano | findstr :3001

# 通用方法
lsof -i :3001  # 可能在WSL中可用
```

## 💡 最佳实践

1. **始终检查服务状态**: 在运行测试前确认所有服务正常
2. **保持服务运行**: 使用background运行，不要频繁重启
3. **监控输出**: 使用BashOutput工具查看实时日志
4. **记录问题**: 发现问题立即记录，不要忽略
5. **验证修复**: 修复后必须重新运行完整测试

---

**文档版本**: 1.0
**创建时间**: 2025-01-14
**用途**: Claude内部测试指南
**保密级别**: 仅供Claude使用