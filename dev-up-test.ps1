param(
  [switch]$KeepUp = $false,
  [switch]$NoInstall = $true,
  [switch]$NoBrowserInstall = $true,
  [switch]$WithDeps = $false
)

$ErrorActionPreference = 'Stop'

Write-Host "======================================="
Write-Host "🚀 Start dev and run intelligent test (Windows)"
Write-Host "   FE: http://localhost:3000"
Write-Host "   API: http://localhost:3002"
Write-Host "   WS:  ws://localhost:3003"
Write-Host "======================================="

# Checks
try { node -v | Out-Null; npm -v | Out-Null } catch { throw "Node.js/npm not found in PATH." }

# Optional installs (default skipped)
if (-not $NoInstall) {
  if (-not (Test-Path .\node_modules\playwright)) {
    Write-Host "📦 Installing root dependencies..."
    npm ci 2>$null; if ($LASTEXITCODE -ne 0) { npm install }
  } else {
    Write-Host "✅ Root dependencies present; skipping npm install"
  }
} else { Write-Host "⏭️  Skipping dependency install (--NoInstall)" }

if (-not $NoBrowserInstall) {
  Write-Host "🧩 Ensuring Playwright browsers (chromium) are installed..."
  if ($WithDeps) { npx playwright install --with-deps chromium } else { npx playwright install chromium }
} else { Write-Host "⏭️  Skipping browser install (--NoBrowserInstall)" }

# Kill any previous processes on ports 3000/3002/3003
Write-Host "🧹 Cleaning previous processes on :3000,:3002,:3003 ..."
$ports = '3000','3002','3003'
$toKill = @()
foreach ($p in $ports) { netstat -ano | Select-String ":$p" | ForEach-Object { $pid = ($_ -split '\s+')[-1]; if ($pid -match '^\d+$') { $toKill += [int]$pid } } }
$toKill = $toKill | Select-Object -Unique
foreach ($pid in $toKill) { try { Stop-Process -Id $pid -Force -ErrorAction Stop } catch {} }

# Start services with log files
$root = Get-Location
$logdir = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logdir | Out-Null

Write-Host "🚀 Starting backend API (3002) ..."
$beCmd = 'npm run dev > "{0}" 2>&1' -f (Join-Path $logdir 'backend-dev.log')
$be = Start-Process -FilePath cmd.exe -ArgumentList '/c',$beCmd -WorkingDirectory (Join-Path $root 'card-game-backend') -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 1

Write-Host "⚡ Starting WebSocket (3003) ..."
$wsCmd = 'npm run websocket > "{0}" 2>&1' -f (Join-Path $logdir 'websocket.log')
$ws = Start-Process -FilePath cmd.exe -ArgumentList '/c',$wsCmd -WorkingDirectory (Join-Path $root 'card-game-backend') -WindowStyle Hidden -PassThru
Start-Sleep -Seconds 1

Write-Host "🎨 Starting frontend (3000) ..."
$feCmd = 'npm run dev > "{0}" 2>&1' -f (Join-Path $logdir 'frontend-dev.log')
$fe = Start-Process -FilePath cmd.exe -ArgumentList '/c',$feCmd -WorkingDirectory (Join-Path $root 'card-game-frontend') -WindowStyle Hidden -PassThru

# Wait readiness
Write-Host "⏳ Waiting for services to be ready ..."
$readyFe=$false; $readyBe=$false
for ($i=0;$i -lt 20;$i++) { # up to ~60s
  Start-Sleep -Seconds 3
  try { $readyFe = ((Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3000' -TimeoutSec 2).StatusCode -ge 200) } catch {}
  try { $readyBe = ((Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3002/api/init-db' -TimeoutSec 2).StatusCode -ge 200) } catch {}
  if ($readyFe -and $readyBe) { break }
}
Write-Host ("PIDs => FE:{0} BE:{1} WS:{2}" -f $fe.Id,$be.Id,$ws.Id)
Write-Host ("Ready => FE:{0} BE:{1}" -f $readyFe,$readyBe)

# Run intelligent test (portrait viewport configured in script)
Write-Host "🧪 Running intelligent-game-test.js ..."
node .\intelligent-game-test.js
$code = $LASTEXITCODE

if (-not $KeepUp) {
  Write-Host "🛑 Stopping services ..."
  Get-Process -Id $fe.Id,$be.Id,$ws.Id -ErrorAction SilentlyContinue | ForEach-Object { try { Stop-Process -Id $_.Id -Force } catch {} }
} else {
  Write-Host "💡 KeepUp enabled: services left running."
}

Write-Host "--- backend-dev.log (tail) ---"; Get-Content -Path (Join-Path $logdir 'backend-dev.log') -Tail 20 -ErrorAction SilentlyContinue
Write-Host "--- websocket.log (tail) ---"; Get-Content -Path (Join-Path $logdir 'websocket.log') -Tail 20 -ErrorAction SilentlyContinue
Write-Host "--- frontend-dev.log (tail) ---"; Get-Content -Path (Join-Path $logdir 'frontend-dev.log') -Tail 20 -ErrorAction SilentlyContinue

exit $code

