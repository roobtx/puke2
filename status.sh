#!/bin/bash

# 乘除法卡玛牌游戏 - 服务状态检查脚本
# Service Status Checker for Card Game

echo "📊 卡玛牌游戏服务状态检查"
echo "======================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 检查端口占用情况
echo "🔍 端口占用情况:"
if lsof -i :3000 >/dev/null 2>&1; then
    echo "   ✅ 端口 3000 (前端): 已占用"
    lsof -i :3000 | grep LISTEN | awk '{print "      PID: " $2 " 进程: " $1}'
else
    echo "   ❌ 端口 3000 (前端): 未占用"
fi

if lsof -i :3002 >/dev/null 2>&1; then
    echo "   ✅ 端口 3002 (后端): 已占用"
    lsof -i :3002 | grep LISTEN | awk '{print "      PID: " $2 " 进程: " $1}'
else
    echo "   ❌ 端口 3002 (后端): 未占用"
fi

echo ""

# 检查服务响应
echo "🌐 服务响应检查:"

# 检查前端
if curl -s --connect-timeout 3 http://localhost:3000 >/dev/null; then
    echo "   ✅ 前端服务 (http://localhost:3000): 正常响应"
else
    echo "   ❌ 前端服务 (http://localhost:3000): 无响应"
fi

# 检查后端
if curl -s --connect-timeout 3 http://localhost:3002/api/init-db >/dev/null; then
    echo "   ✅ 后端服务 (http://localhost:3002): 正常响应"
    
    # 检查数据库连接
    RESULT=$(curl -s --connect-timeout 3 http://localhost:3002/api/init-db | jq -r '.success' 2>/dev/null)
    if [ "$RESULT" = "true" ]; then
        echo "   ✅ 数据库连接: 正常"
    else
        echo "   ⚠️  数据库连接: 异常"
    fi
else
    echo "   ❌ 后端服务 (http://localhost:3002): 无响应"
fi

echo ""

# 检查进程ID文件
echo "📁 进程文件状态:"

# 开发环境进程
if [ -f "$SCRIPT_DIR/logs/backend.pid" ]; then
    DEV_BACKEND_PID=$(cat "$SCRIPT_DIR/logs/backend.pid")
    if ps -p $DEV_BACKEND_PID >/dev/null 2>&1; then
        echo "   ✅ 开发后端进程 (PID: $DEV_BACKEND_PID): 运行中"
    else
        echo "   ❌ 开发后端进程 (PID: $DEV_BACKEND_PID): 已停止"
    fi
else
    echo "   ⚪ 开发后端进程: 未启动"
fi

if [ -f "$SCRIPT_DIR/logs/frontend.pid" ]; then
    DEV_FRONTEND_PID=$(cat "$SCRIPT_DIR/logs/frontend.pid")
    if ps -p $DEV_FRONTEND_PID >/dev/null 2>&1; then
        echo "   ✅ 开发前端进程 (PID: $DEV_FRONTEND_PID): 运行中"
    else
        echo "   ❌ 开发前端进程 (PID: $DEV_FRONTEND_PID): 已停止"
    fi
else
    echo "   ⚪ 开发前端进程: 未启动"
fi

# 生产环境进程
if [ -f "$SCRIPT_DIR/logs/prod-backend.pid" ]; then
    PROD_BACKEND_PID=$(cat "$SCRIPT_DIR/logs/prod-backend.pid")
    if ps -p $PROD_BACKEND_PID >/dev/null 2>&1; then
        echo "   ✅ 生产后端进程 (PID: $PROD_BACKEND_PID): 运行中"
    else
        echo "   ❌ 生产后端进程 (PID: $PROD_BACKEND_PID): 已停止"
    fi
else
    echo "   ⚪ 生产后端进程: 未启动"
fi

if [ -f "$SCRIPT_DIR/logs/prod-frontend.pid" ]; then
    PROD_FRONTEND_PID=$(cat "$SCRIPT_DIR/logs/prod-frontend.pid")
    if ps -p $PROD_FRONTEND_PID >/dev/null 2>&1; then
        echo "   ✅ 生产前端进程 (PID: $PROD_FRONTEND_PID): 运行中"
    else
        echo "   ❌ 生产前端进程 (PID: $PROD_FRONTEND_PID): 已停止"
    fi
else
    echo "   ⚪ 生产前端进程: 未启动"
fi

echo ""

# 检查系统依赖
echo "🔧 系统依赖检查:"

if command -v node >/dev/null 2>&1; then
    NODE_VERSION=$(node --version)
    echo "   ✅ Node.js: $NODE_VERSION"
else
    echo "   ❌ Node.js: 未安装"
fi

if command -v npm >/dev/null 2>&1; then
    NPM_VERSION=$(npm --version)
    echo "   ✅ npm: $NPM_VERSION"
else
    echo "   ❌ npm: 未安装"
fi

if command -v mysql >/dev/null 2>&1; then
    echo "   ✅ MySQL: 已安装"
else
    echo "   ⚠️  MySQL: 未安装或不在PATH中"
fi

echo ""
echo "📋 可用命令:"
echo "   🚀 ./dev-start.sh     - 启动开发环境"
echo "   🛑 ./dev-stop.sh      - 停止开发环境"
echo "   🔄 ./dev-restart.sh   - 重启开发环境"
echo "   🏗️  ./prod-build.sh    - 构建生产版本"
echo "   🚀 ./prod-start.sh    - 启动生产环境"
echo "   🛑 ./prod-stop.sh     - 停止生产环境"
echo "   🔄 ./prod-restart.sh  - 重启生产环境"
echo "   📊 ./status.sh        - 查看服务状态"
echo ""
echo "======================================="