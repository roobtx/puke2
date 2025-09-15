Write-Host "强制关闭所有游戏服务..." -ForegroundColor Yellow

# 强制关闭所有占用3000-3004端口的进程
$pids = @(9664, 36320, 2116, 23280, 49128)
foreach ($pid in $pids) {
    try {
        Stop-Process -Id $pid -Force -ErrorAction Stop
        Write-Host "已关闭进程 $pid" -ForegroundColor Green
    }
    catch {
        Write-Host "进程 $pid 可能已经关闭或不存在" -ForegroundColor Gray
    }
}

Start-Sleep -Seconds 3

Write-Host "验证端口状态..." -ForegroundColor Yellow
$ports = netstat -ano | Select-String ":300"
if ($ports) {
    Write-Host "仍有端口被占用:" -ForegroundColor Red
    $ports
} else {
    Write-Host "所有端口已释放" -ForegroundColor Green
}

Write-Host "正在启动后端服务..." -ForegroundColor Yellow
Set-Location "C:\Puke2\card-game-backend"
Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WindowStyle Hidden

Start-Sleep -Seconds 2

Write-Host "正在启动前端服务..." -ForegroundColor Yellow  
Set-Location "C:\Puke2\card-game-frontend"
Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WindowStyle Hidden

Write-Host "服务重启完成" -ForegroundColor Green