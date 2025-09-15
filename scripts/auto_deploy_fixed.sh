#!/bin/bash
# Fixed deployment script with sudo password

SUDO_PASS="T!T@n1130"

echo "==================================="
echo "Automated Deployment Script"
echo "==================================="

# Step 1: Install Node.js if not exists
echo ""
echo "Step 1: Checking/Installing Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x -o /tmp/setup_node.sh
    echo "$SUDO_PASS" | sudo -S bash /tmp/setup_node.sh
    echo "$SUDO_PASS" | sudo -S apt-get install -y nodejs
else
    echo "Node.js already installed: $(node --version)"
fi

# Step 2: Install PM2 if not exists
echo ""
echo "Step 2: Checking/Installing PM2..."
if ! command -v pm2 &> /dev/null; then
    echo "$SUDO_PASS" | sudo -S npm install -g pm2
else
    echo "PM2 already installed: $(pm2 --version)"
fi

# Step 3: Build Frontend
echo ""
echo "Step 3: Building Frontend..."
cd /home/work/www/coma/card-game-frontend
npm install
npm run build

# Step 4: Build Backend
echo ""
echo "Step 4: Building Backend..."
cd /home/work/www/coma/card-game-backend
npm install
npm run build

# Step 5: Start PM2 Services
echo ""
echo "Step 5: Starting PM2 Services..."
cd /home/work/www/coma
pm2 delete all || true
pm2 start ecosystem.config.js
pm2 save

# Step 6: Setup PM2 Startup
echo ""
echo "Step 6: Setting up PM2 Startup..."
pm2 startup systemd -u work --hp /home/work > /tmp/pm2_startup.txt
PM2_CMD=$(tail -1 /tmp/pm2_startup.txt)
echo "$SUDO_PASS" | sudo -S $PM2_CMD || true

# Step 7: Initialize Database
echo ""
echo "Step 7: Initializing Database..."
sleep 5
curl -X POST http://localhost:3402/api/init-db || true

# Step 8: Show Status
echo ""
echo "Step 8: Checking Status..."
pm2 ls

echo ""
echo "==================================="
echo "Deployment Completed!"
echo "==================================="
echo ""
echo "Site: https://coma.pw15.com"
echo "Check status: pm2 ls"
echo "Check logs: pm2 logs"