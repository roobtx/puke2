# 🎮 卡玛牌游戏 - 脚本使用指南

本项目提供了一套完整的脚本来管理开发和生产环境。

## 📜 脚本列表

### 🔥 开发环境脚本

| 脚本 | 功能 | 描述 |
|------|------|------|
| `./dev-start.sh` | 启动开发环境 | 启动前端(3000)和后端(3002)开发服务器 |
| `./dev-stop.sh` | 停止开发环境 | 停止所有开发服务器进程 |
| `./dev-restart.sh` | 重启开发环境 | 停止并重新启动开发环境 |

### 🏭 生产环境脚本

| 脚本 | 功能 | 描述 |
|------|------|------|
| `./prod-build.sh` | 构建生产版本 | 构建前后端应用并打包到build目录 |
| `./prod-start.sh` | 启动生产环境 | 启动生产模式的前后端服务 |
| `./prod-stop.sh` | 停止生产环境 | 停止所有生产环境进程 |
| `./prod-restart.sh` | 重启生产环境 | 停止并重新启动生产环境 |

### 🔍 管理脚本

| 脚本 | 功能 | 描述 |
|------|------|------|
| `./status.sh` | 查看服务状态 | 检查端口占用、服务响应、进程状态等 |

## 🚀 快速开始

### 开发环境

```bash
# 启动开发环境（首次运行会自动安装依赖）
./dev-start.sh

# 访问应用
# 前端: http://localhost:3000
# 后端: http://localhost:3002

# 停止开发环境
./dev-stop.sh
```

### 一键启动并运行智能测试

```bash
# 启动前后端（3000/3002/WS 3003）并运行智能自动化测试
./dev-up-test.sh

# 保持服务运行（测试结束后不停止）
./dev-up-test.sh --keep-up

# 跳过依赖安装或浏览器安装（若已就绪）
./dev-up-test.sh --no-install --no-browser-install

# 首次在Linux/WSL运行，自动安装系统依赖
./dev-up-test.sh --with-deps
```

说明与依赖：
- 该脚本复用 `dev-start.sh` 启动环境，并运行根目录 `intelligent-game-test.js`（Playwright 驱动，竖屏 475×950）。
- 安装策略为“幂等且可跳过”：若根目录缺少依赖或 Playwright 包则安装；否则跳过。可显式 `--no-install` 跳过。
- 浏览器安装默认执行 `npx playwright install chromium`，已安装则快速跳过；可用 `--no-browser-install` 跳过；首装 Linux/WSL 推荐 `--with-deps`。

### 生产环境

```bash
# 构建生产版本
./prod-build.sh

# 启动生产环境
./prod-start.sh

# 停止生产环境
./prod-stop.sh
```

### 查看状态

```bash
# 检查所有服务状态
./status.sh
```

## 📁 目录结构

运行脚本后会创建以下目录和文件：

```
.
├── logs/                    # 日志文件目录
│   ├── backend.log         # 开发后端日志
│   ├── frontend.log        # 开发前端日志
│   ├── prod-backend.log    # 生产后端日志
│   ├── prod-frontend.log   # 生产前端日志
│   ├── backend.pid         # 开发后端进程ID
│   ├── frontend.pid        # 开发前端进程ID
│   ├── prod-backend.pid    # 生产后端进程ID
│   └── prod-frontend.pid   # 生产前端进程ID
├── build/                   # 生产构建文件
│   ├── start-production.sh # 生产环境启动脚本
│   ├── stop-production.sh  # 生产环境停止脚本
│   └── ...                 # 其他构建文件
└── *.sh                    # 管理脚本
```

## 📋 服务端口

| 服务 | 端口 | 访问地址 |
|------|------|----------|
| 前端服务 | 3000 | http://localhost:3000 |
| 后端API | 3002 | http://localhost:3002 |

## ⚙️ 配置说明

### 数据库配置

确保MySQL数据库已安装并运行，默认配置：
- 主机: localhost
- 用户名: card
- 密码: card123
- 数据库: card

配置文件位置：
- 开发环境: `card-game-backend/.env.local`
- 生产环境: `card-game-frontend/.env.local`

### 环境变量

主要环境变量：
```bash
# 数据库配置
DB_HOST=localhost
DB_USER=card
DB_PASSWORD=card123
DB_NAME=card

# API配置
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002
```

## 🔧 故障排除

### 常见问题

1. **端口被占用**
   ```bash
   # 查看端口占用
   lsof -i :3000
   lsof -i :3002
   
   # 强制停止占用进程
   ./dev-stop.sh
   ./prod-stop.sh
   ```

2. **数据库连接失败**
   ```bash
   # 检查MySQL服务状态
   brew services list | grep mysql  # macOS
   systemctl status mysql           # Linux
   
   # 创建数据库用户和数据库
   mysql -u root -p
   CREATE DATABASE card CHARACTER SET utf8mb4;
   CREATE USER 'card'@'localhost' IDENTIFIED BY 'card123';
   GRANT ALL PRIVILEGES ON card.* TO 'card'@'localhost';
   ```

3. **依赖安装失败**
   ```bash
   # 清理并重新安装
   cd card-game-backend && rm -rf node_modules && npm install
   cd card-game-frontend && rm -rf node_modules && npm install
   ```

4. **查看错误日志**
   ```bash
   # 实时查看日志
   tail -f logs/backend.log
   tail -f logs/frontend.log
   tail -f logs/prod-backend.log
   tail -f logs/prod-frontend.log
   ```

### 重置环境

如果需要完全重置环境：

```bash
# 停止所有服务
./dev-stop.sh
./prod-stop.sh

# 清理日志和构建文件
rm -rf logs build

# 清理依赖
cd card-game-backend && rm -rf node_modules .next
cd card-game-frontend && rm -rf node_modules .next

# 重新启动
./dev-start.sh
```

## 🎯 最佳实践

1. **开发时**: 使用 `dev-start.sh` 启动开发环境，支持热更新
2. **测试时**: 使用 `prod-build.sh && prod-start.sh` 测试生产版本
3. **部署时**: 将 `build/` 目录复制到服务器，使用内置的启动脚本
4. **监控时**: 定期运行 `status.sh` 检查服务状态

## 📞 支持

如果遇到问题：
1. 首先运行 `./status.sh` 查看详细状态
2. 查看相关日志文件
3. 检查数据库连接和端口占用情况
4. 尝试重启相关服务

---

**享受游戏开发！** 🎮✨
