@echo off
chcp 65001 >nul
echo.
echo =============================================
echo        🎮 卡玛币游戏完整服务启动器 🎮
echo =============================================
echo.

REM 获取本机所有IP地址
echo 📡 正在获取网络信息...
echo.

REM 获取本机IP
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
    set "ip=%%i"
    setlocal enabledelayedexpansion
    set "ip=!ip: =!"
    if not "!ip!"=="" if not "!ip!"=="127.0.0.1" (
        echo 🌐 局域网IP: !ip!
        echo    📱 手机访问: http://!ip!:3000
        echo    🎯 多人游戏: http://!ip!:3000/multiplayer
        echo    🔧 后端API: http://!ip!:3002
        echo.
        set "LOCAL_IP=!ip!"
    )
    endlocal
)

echo 🖥️  本机访问: http://localhost:3000
echo 🔧 本机API: http://localhost:3002
echo ⚡ WebSocket: ws://localhost:3012
echo.
echo =============================================
echo 📋 启动顺序:
echo    1️⃣ 后端API服务器 (端口3002)
echo    2️⃣ WebSocket服务器 (端口3012)  
echo    3️⃣ 前端客户端 (端口3000)
echo =============================================
echo.

REM 启动后端API服务器
echo 🚀 启动后端API服务器...
start "🔧 后端API" cmd /k "cd /d %~dp0card-game-backend && npm run dev"

REM 等待3秒
timeout /t 3 /nobreak >nul

REM 启动WebSocket服务器
echo ⚡ 启动WebSocket服务器...
start "📡 WebSocket" cmd /k "cd /d %~dp0card-game-backend && npm run websocket"

REM 等待3秒
timeout /t 3 /nobreak >nul

REM 启动前端服务器
echo 🎮 启动前端客户端...
start "🎮 前端游戏" cmd /k "cd /d %~dp0card-game-frontend && npm run dev"

echo.
echo ✅ 所有服务正在启动中...
echo.
echo =============================================
echo 💡 使用指南:
echo    1. 📱 在手机浏览器访问局域网IP地址
echo    2. 🎯 选择"4人对战模式" 
echo    3. 🏠 创建游戏房间
echo    4. 🤖 添加3个AI虚拟对手
echo    5. 🚀 开始游戏享受多人对战
echo    6. 📱 分享房间号给朋友一起玩
echo =============================================
echo.
echo 🔄 所有服务窗口已打开，按任意键关闭此窗口
pause >nul