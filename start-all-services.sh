#!/bin/bash

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

echo
echo "============================================="
echo -e "${PURPLE}       🎮 卡玛币游戏完整服务启动器 🎮${NC}"
echo "============================================="
echo

# 获取本机所有IP地址
echo -e "${YELLOW}📡 正在获取网络信息...${NC}"
echo

# 获取主要网络接口的IP
LOCAL_IP=$(hostname -I | awk '{print $1}')
if [ -n "$LOCAL_IP" ]; then
    echo -e "${GREEN}🌐 局域网IP: $LOCAL_IP${NC}"
    echo -e "${CYAN}   📱 手机访问: http://$LOCAL_IP:3000${NC}"
    echo -e "${CYAN}   🎯 多人游戏: http://$LOCAL_IP:3000/multiplayer${NC}"
    echo -e "${CYAN}   🔧 后端API: http://$LOCAL_IP:3002${NC}"
    echo
else
    # 备用方法获取IP
    LOCAL_IP=$(ip route get 8.8.8.8 | awk -F"src " 'NR==1{split($2,a," ");print a[1]}' 2>/dev/null)
    if [ -n "$LOCAL_IP" ]; then
        echo -e "${GREEN}🌐 局域网IP: $LOCAL_IP${NC}"
        echo -e "${CYAN}   📱 手机访问: http://$LOCAL_IP:3000${NC}"
        echo -e "${CYAN}   🎯 多人游戏: http://$LOCAL_IP:3000/multiplayer${NC}"
        echo -e "${CYAN}   🔧 后端API: http://$LOCAL_IP:3002${NC}"
        echo
    else
        echo -e "${YELLOW}⚠️  无法自动获取IP，请手动确认网络配置${NC}"
        echo
    fi
fi

echo -e "${BLUE}🖥️  本机访问: http://localhost:3000${NC}"
echo -e "${BLUE}🔧 本机API: http://localhost:3002${NC}"
echo -e "${BLUE}⚡ WebSocket: ws://localhost:3012${NC}"
echo
echo "============================================="
echo -e "${YELLOW}📋 启动顺序:${NC}"
echo -e "${YELLOW}   1️⃣ 后端API服务器 (端口3002)${NC}"
echo -e "${YELLOW}   2️⃣ WebSocket服务器 (端口3012)${NC}"
echo -e "${YELLOW}   3️⃣ 前端客户端 (端口3000)${NC}"
echo "============================================="
echo

# 检查必要工具
check_requirements() {
    local missing_tools=()
    
    if ! command -v node &> /dev/null; then
        missing_tools+=("Node.js")
    fi
    
    if ! command -v npm &> /dev/null; then
        missing_tools+=("npm")
    fi
    
    if ! command -v gnome-terminal &> /dev/null && ! command -v xterm &> /dev/null; then
        echo -e "${YELLOW}⚠️  未检测到图形终端，将使用后台模式启动${NC}"
    fi
    
    if [ ${#missing_tools[@]} -ne 0 ]; then
        echo -e "${RED}❌ 缺少必要工具: ${missing_tools[*]}${NC}"
        echo -e "${YELLOW}💡 Ubuntu/Debian 安装命令:${NC}"
        echo -e "${YELLOW}   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -${NC}"
        echo -e "${YELLOW}   sudo apt-get install -y nodejs npm${NC}"
        exit 1
    fi
}

check_requirements

# 检查目录结构
if [ ! -d "card-game-backend" ] || [ ! -d "card-game-frontend" ]; then
    echo -e "${RED}❌ 项目目录结构不正确${NC}"
    echo -e "${YELLOW}请确保在包含 card-game-backend 和 card-game-frontend 目录的根目录运行此脚本${NC}"
    exit 1
fi

# 安装依赖函数
install_dependencies() {
    local dir=$1
    local name=$2
    
    if [ -d "$dir" ]; then
        cd "$dir"
        if [ ! -d "node_modules" ]; then
            echo -e "${YELLOW}📦 安装${name}依赖...${NC}"
            npm install
            if [ $? -ne 0 ]; then
                echo -e "${RED}❌ ${name}依赖安装失败${NC}"
                exit 1
            fi
        fi
        cd ..
    fi
}

# 安装依赖
install_dependencies "card-game-backend" "后端"
install_dependencies "card-game-frontend" "前端"

# 选择终端启动方式
start_with_terminal() {
    local title=$1
    local cmd=$2
    
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal --title="$title" -- bash -c "$cmd; echo '服务已停止，按任意键关闭...'; read"
    elif command -v xterm &> /dev/null; then
        xterm -T "$title" -e bash -c "$cmd; echo '服务已停止，按任意键关闭...'; read" &
    else
        # 后台模式
        echo -e "${YELLOW}使用后台模式启动: $title${NC}"
        bash -c "$cmd" &
    fi
}

# 启动后端API服务器
echo -e "${GREEN}🚀 启动后端API服务器...${NC}"
start_with_terminal "🔧 后端API服务器" "cd card-game-backend && npm run dev"

# 等待3秒
sleep 3

# 启动WebSocket服务器
echo -e "${GREEN}⚡ 启动WebSocket服务器...${NC}"
start_with_terminal "📡 WebSocket服务器" "cd card-game-backend && npm run websocket"

# 等待3秒
sleep 3

# 启动前端服务器
echo -e "${GREEN}🎮 启动前端客户端...${NC}"
start_with_terminal "🎮 前端游戏客户端" "cd card-game-frontend && npm run dev"

echo
echo -e "${GREEN}✅ 所有服务正在启动中...${NC}"
echo
echo "============================================="
echo -e "${PURPLE}💡 使用指南:${NC}"
echo -e "${YELLOW}   1. 📱 在手机浏览器访问局域网IP地址${NC}"
echo -e "${YELLOW}   2. 🎯 选择"4人对战模式"${NC}"
echo -e "${YELLOW}   3. 🏠 创建游戏房间${NC}"
echo -e "${YELLOW}   4. 🤖 添加3个AI虚拟对手${NC}"
echo -e "${YELLOW}   5. 🚀 开始游戏享受多人对战${NC}"
echo -e "${YELLOW}   6. 📱 分享房间号给朋友一起玩${NC}"
echo "============================================="
echo
echo -e "${BLUE}🔄 所有服务已在新终端窗口中启动${NC}"
echo -e "${YELLOW}💡 如需停止服务，请关闭对应的终端窗口${NC}"
echo -e "${GREEN}按 Ctrl+C 退出此脚本${NC}"

# 保持脚本运行，监控服务状态
trap 'echo -e "\n${YELLOW}正在退出...${NC}"; exit' INT

echo
echo -e "${CYAN}⏰ 服务监控中... (按 Ctrl+C 退出)${NC}"

while true; do
    sleep 5
    # 这里可以添加服务健康检查逻辑
done