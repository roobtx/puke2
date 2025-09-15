# Ubuntu 启动脚本使用指南

## 🚀 快速开始

### 1. 设置执行权限
```bash
chmod +x card-game-backend/start-backend.sh
chmod +x card-game-frontend/start-frontend.sh  
chmod +x start-all-services.sh
```

### 2. 一键启动所有服务
```bash
./start-all-services.sh
```

## 📋 单独启动服务

### 后端服务器
```bash
cd card-game-backend
./start-backend.sh
```

### 前端客户端
```bash
cd card-game-frontend
./start-frontend.sh
```

## 🔧 系统要求

### Ubuntu/Debian 系统安装 Node.js
```bash
# 安装 Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version
npm --version
```

### 依赖工具
- Node.js 16.x 或更高版本
- npm 包管理器
- gnome-terminal 或 xterm (图形界面)

## 🌐 网络访问地址

启动后脚本会自动显示：
- 🖥️ 本机访问: http://localhost:3000
- 📱 局域网访问: http://[您的IP]:3000
- 🎯 多人游戏: http://[您的IP]:3000/multiplayer
- 🔧 后端API: http://[您的IP]:3002
- ⚡ WebSocket: ws://[您的IP]:3012

## 💡 功能特点

- 🎨 彩色输出界面
- 📍 自动检测本机IP和局域网IP
- 🔍 环境依赖检查
- 📦 自动安装npm依赖
- 🖥️ 多终端窗口启动
- 🛡️ 错误处理和提示
- 📱 移动设备友好的访问指南

## 🚨 故障排除

### 端口被占用
```bash
# 查看端口占用
sudo netstat -tulpn | grep :3000
sudo netstat -tulpn | grep :3002
sudo netstat -tulpn | grep :3012

# 杀死占用进程
sudo kill -9 [PID]
```

### 权限问题
```bash
# 如果遇到权限问题，重新设置权限
find . -name "*.sh" -type f -exec chmod +x {} \;
```

### 图形界面问题
如果没有图形界面或终端，脚本会自动切换到后台模式运行。

## 📱 移动设备使用

1. 确保移动设备和服务器在同一局域网
2. 在手机浏览器输入局域网IP地址
3. 访问 http://[IP]:3000 开始游戏
4. 选择"4人对战模式"创建或加入房间

## 🎮 游戏测试

启动服务后可以：
- 访问主页测试基本功能
- 创建多人游戏房间
- 添加AI虚拟对手
- 邀请朋友加入房间对战

所有脚本已针对Ubuntu环境优化，支持自动IP检测和用户友好的启动体验。