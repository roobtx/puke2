@echo off
echo 强制关闭所有游戏相关服务...

REM 关闭所有3000开头端口的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":300"') do (
  if "%%a" neq "0" (
    echo 正在强制停止进程 %%a
    taskkill /F /PID %%a >nul 2>&1
  )
)

echo 等待3秒确保进程完全关闭...
timeout /t 3 /nobreak >nul

echo 验证端口是否已释放...
netstat -ano | findstr ":300"
if %ERRORLEVEL% EQU 0 (
    echo 仍有端口被占用，请手动检查
) else (
    echo 所有端口已成功释放
)