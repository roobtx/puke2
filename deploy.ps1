# Remote deployment script for Kama Card Game
param(
    [string]$Host = "coma.pw15.com",
    [string]$User = "work",
    [string]$Password = "T!T@n1130",
    [string]$RemoteDir = "/home/work/www/coma"
)

# Step 1: Create remote directory
Write-Host "Step 1: Creating remote directory..."
$createDirCmd = "mkdir -p $RemoteDir"
$sshCmd = "ssh -o StrictHostKeyChecking=no $User@$Host `"$createDirCmd`""
Write-Host "Executing: $sshCmd"

# Step 2: Sync code (excluding node_modules, .git, .next)
Write-Host "`nStep 2: Syncing code to remote server..."
$excludeList = @(
    "--exclude=node_modules",
    "--exclude=.git",
    "--exclude=.next",
    "--exclude=logs",
    "--exclude=test-results",
    "--exclude=playwright-report",
    "--exclude=*.png",
    "--exclude=*.jpg",
    "--exclude=*.jpeg"
)

$localDir = "C:\Puke2\"
$rsyncCmd = "rsync -avz --delete $($excludeList -join ' ') $localDir $User@${Host}:$RemoteDir/"
Write-Host "Executing: $rsyncCmd"

# Step 3: Install dependencies and build
Write-Host "`nStep 3: Installing dependencies on remote server..."
$remoteCommands = @(
    "cd $RemoteDir",
    "cd card-game-backend && npm install && npm run build",
    "cd ../card-game-frontend && npm install && npm run build"
)
$remoteCmd = $remoteCommands -join " && "
$sshBuildCmd = "ssh $User@$Host `"$remoteCmd`""
Write-Host "Executing: $sshBuildCmd"

# Step 4: Configure and restart services
Write-Host "`nStep 4: Configuring services..."
$serviceCommands = @(
    "cd $RemoteDir",
    "sudo systemctl restart nginx",
    "pm2 restart all || pm2 start ecosystem.config.js"
)
$serviceCmd = $serviceCommands -join " && "
$sshServiceCmd = "ssh $User@$Host `"$serviceCmd`""
Write-Host "Executing: $sshServiceCmd"

# Step 5: Initialize database
Write-Host "`nStep 5: Initializing database..."
$dbCommands = @(
    "cd $RemoteDir",
    "mysql -u card -pcard123 card < card.sql"
)
$dbCmd = $dbCommands -join " && "
$sshDbCmd = "ssh $User@$Host `"$dbCmd`""
Write-Host "Executing: $sshDbCmd"

Write-Host "`nDeployment script created. Please run manually with proper SSH authentication."
Write-Host "You may need to use tools like putty/plink or configure SSH keys for automated deployment."