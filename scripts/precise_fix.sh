#!/bin/bash

echo "==================================="
echo "Precise Code Fix for Production"
echo "==================================="

# Fix 1: Frontend - Restore the function definitions that were incorrectly commented
echo ""
echo "Fixing Frontend code..."
cd /home/work/www/coma/card-game-frontend

# Restore the original lines 236-237 (remove comment markers)
sed -i "s|// const unsubscribePlayerDisconnected|const unsubscribePlayerDisconnected|g" src/app/multiplayer/game/\[roomCode\]/page.tsx
sed -i "s|// const unsubscribePlayerReconnected|const unsubscribePlayerReconnected|g" src/app/multiplayer/game/\[roomCode\]/page.tsx

# Also restore the cleanup calls if they were commented
sed -i "s|// unsubscribePlayerDisconnected()|unsubscribePlayerDisconnected()|g" src/app/multiplayer/game/\[roomCode\]/page.tsx
sed -i "s|// unsubscribePlayerReconnected()|unsubscribePlayerReconnected()|g" src/app/multiplayer/game/\[roomCode\]/page.tsx

echo "Frontend code fixed!"

# Fix 2: Backend - Remove both acquireTimeout and timeout parameters
echo ""
echo "Fixing Backend MySQL configuration..."
cd /home/work/www/coma/card-game-backend

# Create a corrected version of the file
cat > /tmp/fix_settings.js << 'EOF'
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src/app/api/settings/route.ts');
let content = fs.readFileSync(filePath, 'utf8');

// Remove acquireTimeout line
content = content.replace(/^\s*acquireTimeout:\s*\d+,?\s*$/gm, '');

// Remove timeout line
content = content.replace(/^\s*timeout:\s*\d+,?\s*$/gm, '');

// Clean up any double commas
content = content.replace(/,\s*,/g, ',');

// Clean up trailing comma before closing brace
content = content.replace(/,(\s*\})/g, '$1');

fs.writeFileSync(filePath, content);
console.log('Backend MySQL configuration fixed!');
EOF

node /tmp/fix_settings.js

echo ""
echo "==================================="
echo "All fixes applied successfully!"
echo "==================================="