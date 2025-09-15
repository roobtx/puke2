#!/bin/bash

# Automated deployment script for Kama Card Game
# This script uses expect to handle password authentication

HOST="coma.pw15.com"
USER="work"
PASSWORD="T!T@n1130"
REMOTE_DIR="/home/work/www/coma"

echo "Starting automated deployment for Kama Card Game..."

# Function to run SSH commands with password
run_ssh_command() {
    local command="$1"
    expect << EOF
spawn ssh -o StrictHostKeyChecking=no $USER@$HOST "$command"
expect "password:"
send "$PASSWORD\r"
expect eof
EOF
}

# Function to copy files with password
copy_with_scp() {
    local local_path="$1"
    local remote_path="$2"
    expect << EOF
spawn scp -o StrictHostKeyChecking=no -r "$local_path" "$USER@$HOST:$remote_path"
expect "password:"
send "$PASSWORD\r"
expect eof
EOF
}

echo ""
echo "Step 1: Creating remote directory..."
run_ssh_command "mkdir -p $REMOTE_DIR"

echo ""
echo "Step 2: Syncing code to remote server..."
echo "Copying frontend..."
copy_with_scp "card-game-frontend" "$REMOTE_DIR/"

echo "Copying backend..."
copy_with_scp "card-game-backend" "$REMOTE_DIR/"

echo "Copying configuration files..."
copy_with_scp "ecosystem.config.js" "$REMOTE_DIR/"
copy_with_scp "card.sql" "$REMOTE_DIR/"
copy_with_scp "nginx.conf" "$REMOTE_DIR/"

echo ""
echo "Step 3: Installing dependencies on remote server..."
run_ssh_command "cd $REMOTE_DIR/card-game-backend && npm install && npm run build"
run_ssh_command "cd $REMOTE_DIR/card-game-frontend && npm install && npm run build"

echo ""
echo "Step 4: Configuring Nginx..."
run_ssh_command "cd $REMOTE_DIR && sudo cp nginx.conf /etc/nginx/sites-available/default && sudo systemctl restart nginx"

echo ""
echo "Step 5: Starting PM2 services..."
run_ssh_command "cd $REMOTE_DIR && pm2 restart all || pm2 start ecosystem.config.js"

echo ""
echo "Step 6: Initializing database..."
run_ssh_command "cd $REMOTE_DIR && mysql -u card -pABC1234asdpoif\$asdf\&uasdf1234asd Card < card.sql"

echo ""
echo "Deployment completed!"
echo "You can access the application at: https://coma.pw15.com"