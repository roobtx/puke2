#!/bin/bash

# 乘除法卡玛牌游戏 - 生产环境构建脚本
# Production Build Script for Card Game

echo "🏗️  构建卡玛牌游戏生产版本..."
echo "======================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

# 创建构建目录
mkdir -p build logs

echo "📁 工作目录: $SCRIPT_DIR"
echo ""

# 构建后端
echo "🔧 构建后端 API..."
cd "$SCRIPT_DIR/card-game-backend"

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装后端依赖..."
    npm install --production
    if [ $? -ne 0 ]; then
        echo "❌ 后端依赖安装失败"
        exit 1
    fi
fi

# 构建后端
echo "⚙️  构建后端应用..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ 后端构建失败"
    exit 1
fi
echo "✅ 后端构建完成"

# 构建前端
echo ""
echo "🎨 构建前端应用..."
cd "$SCRIPT_DIR/card-game-frontend"

# 安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装前端依赖..."
    npm install --production
    if [ $? -ne 0 ]; then
        echo "❌ 前端依赖安装失败"
        exit 1
    fi
fi

# 构建前端
echo "⚙️  构建前端应用..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ 前端构建失败"
    exit 1
fi
echo "✅ 前端构建完成"

# 复制构建文件到build目录
echo ""
echo "📦 打包构建文件..."
cd "$SCRIPT_DIR"

# 清理旧的构建文件
rm -rf build/*

# 复制后端构建文件
cp -r card-game-backend/.next build/backend-next
cp -r card-game-backend/src build/backend-src
cp card-game-backend/package.json build/backend-package.json
cp card-game-backend/.env.local build/backend-.env.local 2>/dev/null || echo "后端环境文件不存在，跳过"

# 复制前端构建文件
cp -r card-game-frontend/.next build/frontend-next
cp -r card-game-frontend/public build/frontend-public
cp card-game-frontend/package.json build/frontend-package.json

echo "✅ 构建文件打包完成"

# 生成生产环境启动脚本
cat > build/start-production.sh << 'EOF'
#!/bin/bash

echo "🚀 启动卡玛牌游戏生产环境..."
echo "======================================="

# 启动后端
cd "$(dirname "$0")"
export NODE_ENV=production

# 复制环境文件
if [ -f "backend-.env.local" ]; then
    cp backend-.env.local ../card-game-backend/.env.local
fi

echo "🔧 启动后端 API (端口 3002)..."
cd ../card-game-backend && nohup npm start > ../logs/prod-backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > ../logs/prod-backend.pid
echo "后端进程 PID: $BACKEND_PID"

sleep 5

echo "🎨 启动前端服务 (端口 3000)..."
cd ../card-game-frontend && nohup npm start > ../logs/prod-frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > ../logs/prod-frontend.pid
echo "前端进程 PID: $FRONTEND_PID"

echo ""
echo "🎉 生产环境启动完成！"
echo "📱 访问地址: http://localhost:3000"
echo "🔧 API地址: http://localhost:3002"
echo ""
echo "停止服务运行: ./stop-production.sh"
EOF

# 生成生产环境停止脚本
cat > build/stop-production.sh << 'EOF'
#!/bin/bash

echo "🛑 停止卡玛牌游戏生产环境..."

BACKEND_PID=""
FRONTEND_PID=""

if [ -f "../logs/prod-backend.pid" ]; then
    BACKEND_PID=$(cat ../logs/prod-backend.pid)
    kill $BACKEND_PID 2>/dev/null && echo "✅ 后端服务已停止"
    rm -f ../logs/prod-backend.pid
fi

if [ -f "../logs/prod-frontend.pid" ]; then
    FRONTEND_PID=$(cat ../logs/prod-frontend.pid)
    kill $FRONTEND_PID 2>/dev/null && echo "✅ 前端服务已停止"
    rm -f ../logs/prod-frontend.pid
fi

echo "🎯 生产环境已停止"
EOF

chmod +x build/start-production.sh
chmod +x build/stop-production.sh

echo ""
echo "🎉 生产环境构建完成！"
echo "======================================="
echo "📁 构建文件位置: ./build/"
echo "🚀 启动生产环境: cd build && ./start-production.sh"
echo "🛑 停止生产环境: cd build && ./stop-production.sh"
echo ""
echo "📋 部署说明:"
echo "1. 将 build/ 目录复制到服务器"
echo "2. 确保服务器已安装 Node.js 和 MySQL"
echo "3. 配置数据库连接信息"
echo "4. 运行 ./start-production.sh"