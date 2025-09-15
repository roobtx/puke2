@echo off
chcp 65001 >nul
echo.
echo ========================================
echo         卡玛币游戏前端客户端启动
echo ========================================
echo.

REM 获取本机IP地址
echo 📱 正在获取网络信息...
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /i "IPv4"') do (
    set "ip=%%i"
    setlocal enabledelayedexpansion
    set "ip=!ip: =!"
    if not "!ip!"=="" (
        echo 🖥️  本机IP: !ip!
        echo 📱 手机访问地址: http://!ip!:3000
        echo 🌐 局域网多人游戏: http://!ip!:3000/multiplayer
        goto :found_ip
    )
    endlocal
)
:found_ip

echo.
echo 🎮 启动前端游戏客户端 (端口: 3000)
echo 📋 游戏规则: guize.md
echo.
echo ========================================
echo 💡 使用说明:
echo    1. 📱 手机浏览器访问上述地址
echo    2. 🎯 选择"4人对战模式"
echo    3. 🏠 创建或加入房间
echo    4. 🤖 添加AI虚拟对手
echo    5. 🚀 开始游戏
echo ========================================
echo.

REM 启动前端开发服务器
npm run dev

pause