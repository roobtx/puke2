#!/bin/bash

# One-click deployment script for coma.pw15.com
# Run this script directly on the server

set -e

echo "==================================="
echo "Starting One-Click Deployment"
echo "==================================="

# Step 1: Install Node.js 20.x
echo ""
echo "Step 1: Installing Node.js 20.x..."
curl -fsSL https://deb.nodesource.com/setup_20.x -o /tmp/setup_node.sh
sudo bash /tmp/setup_node.sh
sudo apt-get install -y nodejs

# Step 2: Install PM2
echo ""
echo "Step 2: Installing PM2..."
sudo npm install -g pm2

# Step 3: Navigate to project directory
echo ""
echo "Step 3: Navigating to project directory..."
cd /home/work/www/coma

# Step 4: Build Frontend
echo ""
echo "Step 4: Building Frontend..."
cd card-game-frontend
npm install
npm run build

# Step 5: Build Backend
echo ""
echo "Step 5: Building Backend..."
cd ../card-game-backend
npm install
npm run build

# Step 6: Start PM2 Services
echo ""
echo "Step 6: Starting PM2 Services..."
cd /home/work/www/coma
pm2 delete all || true
pm2 start ecosystem.config.js
pm2 save

# Step 7: Setup PM2 Startup
echo ""
echo "Step 7: Setting up PM2 Startup..."
pm2 startup systemd -u work --hp /home/work
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u work --hp /home/work

# Step 8: Initialize Database
echo ""
echo "Step 8: Initializing Database..."
sleep 5
curl -X POST http://localhost:3402/api/init-db

# Step 9: Show Status
echo ""
echo "Step 9: Checking Status..."
pm2 ls

echo ""
echo "==================================="
echo "Deployment Completed Successfully!"
echo "==================================="
echo ""
echo "You can now access the site at: https://coma.pw15.com"
echo ""
echo "To check status: pm2 ls"
echo "To check logs: pm2 logs"