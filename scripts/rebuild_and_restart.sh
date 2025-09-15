#!/bin/bash

echo "==================================="
echo "Rebuilding and Restarting Services"
echo "==================================="

# Step 1: Build Frontend
echo ""
echo "Step 1: Building Frontend..."
cd /home/work/www/coma/card-game-frontend
npm run build

if [ $? -eq 0 ]; then
    echo "Frontend build successful!"
else
    echo "Frontend build failed, but continuing..."
fi

# Step 2: Build Backend
echo ""
echo "Step 2: Building Backend..."
cd /home/work/www/coma/card-game-backend
npm run build

if [ $? -eq 0 ]; then
    echo "Backend build successful!"
else
    echo "Backend build failed, but continuing..."
fi

# Step 3: Restart PM2 Services
echo ""
echo "Step 3: Restarting PM2 Services..."
cd /home/work/www/coma
pm2 restart all
pm2 save

# Step 4: Show Status
echo ""
echo "Step 4: Checking Status..."
pm2 ls

# Step 5: Wait and test
echo ""
echo "Step 5: Waiting for services to start..."
sleep 10

# Step 6: Test endpoints
echo ""
echo "Step 6: Testing endpoints..."
echo "Testing frontend on port 3401..."
curl -I http://localhost:3401 2>/dev/null | head -3

echo ""
echo "Testing backend on port 3402..."
curl -I http://localhost:3402/api/init-db 2>/dev/null | head -3

echo ""
echo "Testing WebSocket on port 3403..."
curl -I http://localhost:3403 2>/dev/null | head -3

echo ""
echo "==================================="
echo "Rebuild and restart completed!"
echo "==================================="
echo ""
echo "Check site: https://coma.pw15.com"
echo "Check logs: pm2 logs"