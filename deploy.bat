@echo off
echo Starting remote deployment for Kama Card Game...

set HOST=coma.pw15.com
set USER=work
set PASSWORD=T!T@n1130
set REMOTE_DIR=/home/work/www/coma

echo.
echo Step 1: Creating remote directory...
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "mkdir -p %REMOTE_DIR%"
if %ERRORLEVEL% NEQ 0 (
    echo Failed to create remote directory. Trying alternative method...
    echo Please manually create directory: %REMOTE_DIR%
)

echo.
echo Step 2: Syncing code to remote server...
echo Copying frontend...
pscp -r -pw %PASSWORD% card-game-frontend %USER%@%HOST%:%REMOTE_DIR%/

echo Copying backend...
pscp -r -pw %PASSWORD% card-game-backend %USER%@%HOST%:%REMOTE_DIR%/

echo Copying configuration files...
pscp -pw %PASSWORD% ecosystem.config.js %USER%@%HOST%:%REMOTE_DIR%/
pscp -pw %PASSWORD% card.sql %USER%@%HOST%:%REMOTE_DIR%/
pscp -pw %PASSWORD% nginx.conf %USER%@%HOST%:%REMOTE_DIR%/

echo.
echo Step 3: Installing dependencies on remote server...
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "cd %REMOTE_DIR%/card-game-backend && npm install && npm run build"
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "cd %REMOTE_DIR%/card-game-frontend && npm install && npm run build"

echo.
echo Step 4: Configuring services...
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "cd %REMOTE_DIR% && sudo cp nginx.conf /etc/nginx/sites-available/default && sudo systemctl restart nginx"
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "cd %REMOTE_DIR% && pm2 restart all || pm2 start ecosystem.config.js"

echo.
echo Step 5: Initializing database...
echo %PASSWORD% | plink -ssh -l %USER% -pw %PASSWORD% %HOST% "cd %REMOTE_DIR% && mysql -u card -pcard123 card < card.sql"

echo.
echo Deployment completed!
pause