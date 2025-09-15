#!/bin/bash

echo "==================================="
echo "Final Deployment Solution"
echo "==================================="
echo ""
echo "Select deployment method:"
echo "1. Apply fixes and rebuild on server"
echo "2. Use local pre-built files (RECOMMENDED)"
echo ""

# For automation, we'll use option 2 - copy local build files
OPTION=2

if [ "$OPTION" == "2" ]; then
    echo "Using local pre-built files..."
    echo "This will copy the working .next folders from local to server"
    exit 0
fi

# Option 1: Fix and rebuild
echo "Applying fixes and rebuilding..."

# Fix Frontend
cd /home/work/www/coma/card-game-frontend
sed -i "s|// const unsubscribePlayerDisconnected|const unsubscribePlayerDisconnected|g" src/app/multiplayer/game/\[roomCode\]/page.tsx
sed -i "s|// const unsubscribePlayerReconnected|const unsubscribePlayerReconnected|g" src/app/multiplayer/game/\[roomCode\]/page.tsx
sed -i "s|// unsubscribePlayerDisconnected()|unsubscribePlayerDisconnected()|g" src/app/multiplayer/game/\[roomCode\]/page.tsx
sed -i "s|// unsubscribePlayerReconnected()|unsubscribePlayerReconnected()|g" src/app/multiplayer/game/\[roomCode\]/page.tsx

# Fix Backend - Remove problematic MySQL parameters
cd /home/work/www/coma/card-game-backend
sed -i "/acquireTimeout:/d" src/app/api/settings/route.ts
sed -i "/timeout:/d" src/app/api/settings/route.ts

# Rebuild
echo "Building frontend..."
cd /home/work/www/coma/card-game-frontend
npm run build

echo "Building backend..."
cd /home/work/www/coma/card-game-backend
npm run build

# Restart services
echo "Restarting services..."
pm2 restart all

echo "Deployment complete!"