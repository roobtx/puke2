param(
  [switch]$KeepUp = $true,
  [int]$Tail = 0
)

$ErrorActionPreference = 'Stop'
# Force UTF-8 console to avoid mojibake in Chinese logs
try {
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [Console]::OutputEncoding = $utf8
  $OutputEncoding = $utf8
} catch {}

Write-Host "======================================="
Write-Host "馃獎 Watch logs and run intelligent test"
Write-Host "   FE: http://localhost:3000"
Write-Host "   API: http://localhost:3002"
Write-Host "   WS:  ws://localhost:3003"
Write-Host "======================================="

$root = Get-Location
$logdir = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logdir | Out-Null

# Start lightweight log watchers (jobs). Prefix each line.
function Start-LogWatch([string]$Path, [string]$Prefix) {
  if (-not (Test-Path $Path)) { New-Item -ItemType File -Path $Path -Force | Out-Null }
  $sb = {
    param($p,$pre,$tail)
    try {
      Get-Content -Path $p -Wait -Tail $tail -Encoding utf8 | ForEach-Object { Write-Output ("[$pre] $_") }
    } catch {}
  }
  Start-Job -ScriptBlock $sb -ArgumentList $Path,$Prefix,$Tail | Out-Null
}

Start-LogWatch (Join-Path $logdir 'backend-dev.log')   'backend'
Start-LogWatch (Join-Path $logdir 'websocket.log')     'websocket'
Start-LogWatch (Join-Path $logdir 'frontend-dev.log')  'frontend'

try {
  # Run the Windows runner (keeps services up by default)
  $argsList = @('-KeepUp')
  if ($KeepUp) { $argsList = @('-KeepUp') } else { $argsList = @() }
  Write-Host "馃殌 launching dev-up-test.ps1 $($argsList -join ' ')"
  & (Join-Path $root 'dev-up-test.ps1') @argsList
  $code = $LASTEXITCODE
  Write-Host ("鉁?dev-up-test.ps1 finished with exit code {0}" -f $code)
} finally {
  # Stop watchers (鍏煎鑰佺増鏈?PowerShell锛屾棤 -Force 鍙傛暟)
  Get-Job | Where-Object { $_.State -eq 'Running' } | ForEach-Object { try { Stop-Job $_ -ErrorAction SilentlyContinue } catch {} }
  Get-Job | ForEach-Object { try { Remove-Job $_ -ErrorAction SilentlyContinue } catch {} }
}

exit $code

