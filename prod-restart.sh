#!/bin/bash

# 乘除法卡玛牌游戏 - 生产环境重启脚本
# Production Environment Restarter for Card Game

echo "🔄 重启卡玛牌游戏生产环境..."
echo "======================================="

# 获取脚本所在目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 先停止服务
echo "1️⃣  停止现有服务..."
bash "$SCRIPT_DIR/prod-stop.sh"

# 等待一下
echo "⏳ 等待进程完全停止..."
sleep 5

echo ""
echo "2️⃣  启动新服务..."

# 重新启动
bash "$SCRIPT_DIR/prod-start.sh"