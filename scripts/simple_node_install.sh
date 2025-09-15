#!/bin/bash
# Simple Node.js installation script to run on remote server

echo "Installing Node.js 20.x..."

# Download and run NodeSource setup script
curl -fsSL https://deb.nodesource.com/setup_20.x -o /tmp/setup_node.sh
echo 'T!T@n1130' | sudo -S bash /tmp/setup_node.sh

# Install Node.js
echo 'T!T@n1130' | sudo -S apt-get install -y nodejs

# Install PM2 globally
echo 'T!T@n1130' | sudo -S npm install -g pm2

# Verify installation
node --version
npm --version
pm2 --version

echo "Node.js and PM2 installation completed!"