#!/bin/bash

# 乘除法卡玛牌游戏 - 生产环境停止脚本
# Production Environment Stopper for Card Game

echo "🛑 停止卡玛牌游戏生产环境..."
echo "======================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 读取进程ID
BACKEND_PID=""
FRONTEND_PID=""

if [ -f "$SCRIPT_DIR/logs/prod-backend.pid" ]; then
    BACKEND_PID=$(cat "$SCRIPT_DIR/logs/prod-backend.pid")
fi

if [ -f "$SCRIPT_DIR/logs/prod-frontend.pid" ]; then
    FRONTEND_PID=$(cat "$SCRIPT_DIR/logs/prod-frontend.pid")
fi

# 停止进程
if [ ! -z "$BACKEND_PID" ]; then
    echo "⏹️  停止后端服务 (PID: $BACKEND_PID)..."
    kill $BACKEND_PID 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✅ 后端服务已停止"
    else
        echo "⚠️  后端进程可能已经停止"
    fi
    rm -f "$SCRIPT_DIR/logs/prod-backend.pid"
else
    echo "⚠️  未找到后端进程ID"
fi

if [ ! -z "$FRONTEND_PID" ]; then
    echo "⏹️  停止前端服务 (PID: $FRONTEND_PID)..."
    kill $FRONTEND_PID 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✅ 前端服务已停止"
    else
        echo "⚠️  前端进程可能已经停止"
    fi
    rm -f "$SCRIPT_DIR/logs/prod-frontend.pid"
else
    echo "⚠️  未找到前端进程ID"
fi

# 清理可能残留的进程
echo "🧹 清理残留进程..."
pkill -f "next start" 2>/dev/null
pkill -f "card-game" 2>/dev/null

# 检查端口是否被释放
sleep 2
if lsof -i :3000 >/dev/null 2>&1; then
    echo "⚠️  端口 3000 仍被占用"
    echo "   运行 'lsof -i :3000' 查看占用进程"
else
    echo "✅ 端口 3000 已释放"
fi

if lsof -i :3002 >/dev/null 2>&1; then
    echo "⚠️  端口 3002 仍被占用"
    echo "   运行 'lsof -i :3002' 查看占用进程"
else
    echo "✅ 端口 3002 已释放"
fi

echo ""
echo "🎯 生产环境已停止"
echo "======================================="
echo "🚀 重新启动: ./prod-start.sh"