@echo off
chcp 65001 >nul
echo.
echo ========================================
echo         卡玛币游戏后端服务器启动
echo ========================================
echo.

REM 获取本机IP地址
echo 📡 正在获取网络信息...
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
    set "ip=%%i"
    setlocal enabledelayedexpansion
    set "ip=!ip: =!"
    if not "!ip!"=="" (
        echo 🖥️  本机IP: !ip!
        echo 🌐 局域网访问地址: http://!ip!:3002
        goto :found_ip
    )
    endlocal
)
:found_ip

echo.
echo 🚀 启动后端API服务器 (端口: 3002)
echo ⚡ WebSocket服务器 (端口: 3012)
echo.
echo ========================================
echo.

REM 启动API服务器
start "后端API服务器" cmd /k "cd /d %~dp0 && npm run dev"

REM 等待2秒
timeout /t 2 /nobreak >nul

REM 启动WebSocket服务器
start "WebSocket服务器" cmd /k "cd /d %~dp0 && npm run websocket"

echo ✅ 后端服务已启动
echo 📝 API文档: http://localhost:3002/api/init-db
echo 📝 WebSocket端点: ws://localhost:3012
echo.
pause