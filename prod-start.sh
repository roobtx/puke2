#!/bin/bash

# 乘除法卡玛牌游戏 - 生产环境启动脚本
# Production Environment Launcher for Card Game

echo "🚀 启动卡玛牌游戏生产环境..."
echo "======================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 检查是否已构建
if [ ! -d "$SCRIPT_DIR/build" ]; then
    echo "⚠️  未找到构建文件，开始构建..."
    bash "$SCRIPT_DIR/prod-build.sh"
    if [ $? -ne 0 ]; then
        echo "❌ 构建失败"
        exit 1
    fi
fi

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 创建日志目录
mkdir -p logs

export NODE_ENV=production

echo "📁 工作目录: $SCRIPT_DIR"
echo ""

# 启动后端服务
echo "🔧 启动后端 API 服务 (端口 3002)..."
cd "$SCRIPT_DIR/card-game-backend"
nohup npm start > "$SCRIPT_DIR/logs/prod-backend.log" 2>&1 & 
BACKEND_PID=$!
echo "后端进程 PID: $BACKEND_PID"

# 等待后端启动
echo "⏳ 等待后端服务启动..."
sleep 8

# 检查后端是否启动成功
if curl -s http://localhost:3002/api/init-db > /dev/null; then
    echo "✅ 后端服务启动成功 - http://localhost:3002"
else
    echo "❌ 后端服务启动失败，检查日志: logs/prod-backend.log"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# 启动前端服务
echo "🎨 启动前端服务 (端口 3000)..."
cd "$SCRIPT_DIR/card-game-frontend"
nohup npm start > "$SCRIPT_DIR/logs/prod-frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "前端进程 PID: $FRONTEND_PID"

# 等待前端启动
echo "⏳ 等待前端服务启动..."
sleep 8

# 检查前端是否启动成功
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ 前端服务启动成功 - http://localhost:3000"
else
    echo "❌ 前端服务启动失败，检查日志: logs/prod-frontend.log"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 1
fi

# 保存进程ID到文件
echo "$BACKEND_PID" > "$SCRIPT_DIR/logs/prod-backend.pid"
echo "$FRONTEND_PID" > "$SCRIPT_DIR/logs/prod-frontend.pid"

echo ""
echo "🎉 生产环境启动完成！"
echo "======================================="
echo "📱 游戏地址: http://localhost:3000"
echo "🔧 API 地址: http://localhost:3002"
echo ""
echo "📄 日志文件:"
echo "   - 后端: logs/prod-backend.log"
echo "   - 前端: logs/prod-frontend.log"
echo ""
echo "⏹️  停止服务: ./prod-stop.sh"
echo "🔄 重启服务: ./prod-restart.sh"
echo ""
echo "🎮 生产环境就绪！"