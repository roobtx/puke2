#!/bin/bash

# 乘除法卡玛牌游戏 - 开发环境启动脚本
# Development Environment Launcher for Card Game

echo "🎮 启动卡玛牌游戏开发环境..."
echo "======================================="

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 检查MySQL
if ! command -v mysql &> /dev/null; then
    echo "⚠️  MySQL 未安装或未在PATH中，请确保MySQL已安装并运行"
fi

# 创建日志目录
mkdir -p logs

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "📁 工作目录: $SCRIPT_DIR"
echo ""

# 检查依赖是否已安装
echo "🔍 检查项目依赖..."

if [ ! -d "$SCRIPT_DIR/card-game-backend/node_modules" ]; then
    echo "📦 安装后端依赖..."
    cd "$SCRIPT_DIR/card-game-backend" && npm install
    if [ $? -ne 0 ]; then
        echo "❌ 后端依赖安装失败"
        exit 1
    fi
fi

if [ ! -d "$SCRIPT_DIR/card-game-frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd "$SCRIPT_DIR/card-game-frontend" && npm install
    if [ $? -ne 0 ]; then
        echo "❌ 前端依赖安装失败"
        exit 1
    fi
fi

echo "✅ 依赖检查完成"
echo ""

# 启动后端服务 (API + WebSocket)
echo "🚀 启动后端服务 (API: 3002, WebSocket: 3003)..."
cd "$SCRIPT_DIR/card-game-backend"
nohup npm run dev:all > "$SCRIPT_DIR/logs/backend.log" 2>&1 & 
BACKEND_PID=$!
echo "后端进程 PID: $BACKEND_PID"

# 等待后端启动
echo "⏳ 等待后端服务启动..."
sleep 8

# 检查后端是否启动成功
if curl -s http://localhost:3002/api/init-db > /dev/null; then
    echo "✅ 后端 API 服务启动成功 - http://localhost:3002"
else
    echo "❌ 后端服务启动失败，检查日志: logs/backend.log"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# 启动前端服务
echo "🎨 启动前端服务 (端口 3000)..."
cd "$SCRIPT_DIR/card-game-frontend"
nohup npm run dev > "$SCRIPT_DIR/logs/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "前端进程 PID: $FRONTEND_PID"

# 等待前端启动
echo "⏳ 等待前端服务启动..."
sleep 5

# 检查前端是否启动成功
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ 前端服务启动成功 - http://localhost:3000"
else
    echo "❌ 前端服务启动失败，检查日志: logs/frontend.log"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 1
fi

# 保存进程ID到文件
echo "$BACKEND_PID" > "$SCRIPT_DIR/logs/backend.pid"
echo "$FRONTEND_PID" > "$SCRIPT_DIR/logs/frontend.pid"

echo ""
echo "🎉 开发环境启动完成！"
echo "======================================="
echo "📱 前端界面: http://localhost:3000"
echo "🔧 后端 API: http://localhost:3002"
echo "🎮 WebSocket游戏服务器: http://localhost:3003"
echo "📋 API 文档: http://localhost:3002"
echo ""
echo "📄 日志文件:"
echo "   - 后端: logs/backend.log"
echo "   - 前端: logs/frontend.log"
echo ""
echo "⏹️  停止服务: ./dev-stop.sh"
echo "🔄 重启服务: ./dev-restart.sh"
echo ""
echo "🎮 开始游戏吧！"