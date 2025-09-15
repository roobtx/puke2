@echo off
echo 正在查找并停止占用端口3002的进程...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3002') do (
  if "%%a" neq "0" (
    echo 正在停止进程 %%a
    taskkill /F /PID %%a >nul 2>&1
  )
)

echo 等待2秒...
timeout /t 2 /nobreak >nul

echo 正在启动后端服务...
cd /d "C:\Puke2\card-game-backend"
start /b npm run dev

echo 后端服务重启完成