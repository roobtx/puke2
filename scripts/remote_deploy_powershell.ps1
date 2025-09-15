# Remote deployment script for Windows PowerShell
param(
    [string]$ServerHost = "coma.pw15.com",
    [string]$ServerUser = "work",
    [string]$ServerPass = "T!T@n1130"
)

$RemoteDir = "/home/work/www/coma"
$ErrorActionPreference = "Stop"

Write-Host "==> Creating remote directory $RemoteDir" -ForegroundColor Green
$sshCommand = "mkdir -p $RemoteDir && sudo chown -R ${ServerUser}:${ServerUser} $RemoteDir || true"
echo $ServerPass | ssh "${ServerUser}@${ServerHost}" $sshCommand

Write-Host "==> Syncing repository to remote" -ForegroundColor Green
# Using robocopy for Windows then scp
$tempDir = "$env:TEMP\coma-deploy"
if (Test-Path $tempDir) { Remove-Item -Recurse -Force $tempDir }
New-Item -ItemType Directory -Path $tempDir | Out-Null

# Copy files excluding unnecessary ones
robocopy . $tempDir /E /XD node_modules .git .next logs /XF *.log

# Compress for transfer
Compress-Archive -Path "$tempDir\*" -DestinationPath "$tempDir.zip" -Force

# Transfer using scp with password
echo $ServerPass | scp -o StrictHostKeyChecking=no "$tempDir.zip" "${ServerUser}@${ServerHost}:/tmp/coma-deploy.zip"

# Extract on remote
$extractCommand = @"
cd /tmp &&
unzip -q -o coma-deploy.zip -d coma-deploy &&
rsync -a --delete /tmp/coma-deploy/ $RemoteDir/ &&
rm -rf /tmp/coma-deploy /tmp/coma-deploy.zip
"@
echo $ServerPass | ssh "${ServerUser}@${ServerHost}" $extractCommand

Write-Host "==> Running remote deploy script" -ForegroundColor Green
$deployCommand = "cd $RemoteDir && SUDO_PASS='$ServerPass' bash scripts/deploy_on_ubuntu.sh"
echo $ServerPass | ssh "${ServerUser}@${ServerHost}" $deployCommand

Write-Host "==> Copying nginx config and reloading" -ForegroundColor Green
$nginxCommand = @"
echo '$ServerPass' | sudo -S cp $RemoteDir/deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf &&
echo '$ServerPass' | sudo -S nginx -t &&
echo '$ServerPass' | sudo -S systemctl reload nginx
"@
echo $ServerPass | ssh "${ServerUser}@${ServerHost}" $nginxCommand

Write-Host "==> Triggering DB init (idempotent)" -ForegroundColor Green
echo $ServerPass | ssh "${ServerUser}@${ServerHost}" "curl -sS -X POST https://coma.pw15.com/api/init-db || true"

Write-Host "==> Remote deployment done." -ForegroundColor Green

# Cleanup
Remove-Item -Force "$tempDir.zip" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $tempDir -ErrorAction SilentlyContinue