#!/bin/bash

# 设置颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo
echo "========================================"
echo -e "${BLUE}        卡玛币游戏前端客户端启动${NC}"
echo "========================================"
echo

# 获取本机IP地址
echo -e "${YELLOW}📱 正在获取网络信息...${NC}"

# 获取主要网络接口的IP
LOCAL_IP=$(hostname -I | awk '{print $1}')
if [ -n "$LOCAL_IP" ]; then
    echo -e "${GREEN}🖥️  本机IP: $LOCAL_IP${NC}"
    echo -e "${CYAN}📱 手机访问地址: http://$LOCAL_IP:3000${NC}"
    echo -e "${CYAN}🌐 局域网多人游戏: http://$LOCAL_IP:3000/multiplayer${NC}"
else
    # 备用方法获取IP
    LOCAL_IP=$(ip route get 8.8.8.8 | awk -F"src " 'NR==1{split($2,a," ");print a[1]}' 2>/dev/null)
    if [ -n "$LOCAL_IP" ]; then
        echo -e "${GREEN}🖥️  本机IP: $LOCAL_IP${NC}"
        echo -e "${CYAN}📱 手机访问地址: http://$LOCAL_IP:3000${NC}"
        echo -e "${CYAN}🌐 局域网多人游戏: http://$LOCAL_IP:3000/multiplayer${NC}"
    else
        echo -e "${YELLOW}⚠️  无法自动获取IP，请手动确认网络配置${NC}"
    fi
fi

echo
echo -e "${BLUE}🎮 启动前端游戏客户端 (端口: 3000)${NC}"
echo -e "${BLUE}📋 游戏规则: guize.md${NC}"
echo
echo "========================================"
echo -e "${YELLOW}💡 使用说明:${NC}"
echo -e "${YELLOW}   1. 📱 手机浏览器访问上述地址${NC}"
echo -e "${YELLOW}   2. 🎯 选择"4人对战模式"${NC}"
echo -e "${YELLOW}   3. 🏠 创建或加入房间${NC}"
echo -e "${YELLOW}   4. 🤖 添加AI虚拟对手${NC}"
echo -e "${YELLOW}   5. 🚀 开始游戏${NC}"
echo "========================================"
echo

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js 未安装，请先安装 Node.js${NC}"
    echo -e "${YELLOW}💡 Ubuntu/Debian 安装命令:${NC}"
    echo -e "${YELLOW}   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -${NC}"
    echo -e "${YELLOW}   sudo apt-get install -y nodejs${NC}"
    exit 1
fi

# 检查npm是否安装
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm 未安装，请先安装 npm${NC}"
    echo -e "${YELLOW}💡 安装命令: sudo apt-get install npm${NC}"
    exit 1
fi

# 检查package.json是否存在
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ package.json 文件不存在，请确认在正确目录运行脚本${NC}"
    exit 1
fi

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 安装项目依赖...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ 依赖安装失败${NC}"
        exit 1
    fi
fi

echo -e "${GREEN}🚀 启动前端开发服务器...${NC}"
echo

# 启动前端开发服务器
npm run dev

echo
echo -e "${GREEN}✅ 前端服务已停止${NC}"