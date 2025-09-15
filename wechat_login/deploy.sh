#!/bin/bash

# WeChat Login System Deployment Script
# Usage: ./deploy.sh

set -e

echo "🚀 Starting WeChat Login System Deployment..."

# Configuration
APP_NAME="wechat-login"
APP_DIR="/home/work/www/coma"
NGINX_CONF="/etc/nginx/sites-enabled/coma.conf"
LOGS_DIR="$APP_DIR/logs"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    print_error "Please don't run this script as root"
    exit 1
fi

# Create logs directory
print_status "Creating logs directory..."
mkdir -p "$LOGS_DIR"

# Install PM2 globally if not installed
if ! command -v pm2 &> /dev/null; then
    print_warning "PM2 not found. Installing PM2..."
    npm install -g pm2
    print_status "PM2 installed successfully"
fi

# Copy Nginx configuration
print_status "Setting up Nginx configuration..."
sudo cp coma.conf "$NGINX_CONF"
print_status "Nginx configuration copied to $NGINX_CONF"

# Test Nginx configuration
print_status "Testing Nginx configuration..."
sudo nginx -t
if [ $? -eq 0 ]; then
    print_status "Nginx configuration test passed"
else
    print_error "Nginx configuration test failed"
    exit 1
fi

# Install Node.js dependencies
print_status "Installing Node.js dependencies..."
npm install --production

# Set up database schema
print_status "Setting up database schema..."
mysql -u iedu -p'u!@#$c!@asdf2a!@#$wefdahesfdjAWDF@131' edu < schema.sql
print_status "Database schema applied successfully"

# Stop existing PM2 process if running
if pm2 list | grep -q "$APP_NAME"; then
    print_warning "Stopping existing $APP_NAME process..."
    pm2 stop "$APP_NAME"
    pm2 delete "$APP_NAME"
fi

# Start application with PM2
print_status "Starting application with PM2..."
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
print_status "Saving PM2 configuration..."
pm2 save

# Setup PM2 startup script
print_status "Setting up PM2 startup script..."
PM2_STARTUP=$(pm2 startup | tail -1)
if [[ $PM2_STARTUP == sudo* ]]; then
    print_warning "Please run the following command manually:"
    echo "$PM2_STARTUP"
fi

# Reload Nginx
print_status "Reloading Nginx..."
sudo nginx -s reload

# Check application status
print_status "Checking application status..."
sleep 3
pm2 show "$APP_NAME"

# Test application
print_status "Testing application..."
HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3511/ || echo "000")
if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "302" ]; then
    print_status "Application is responding on port 3511"
else
    print_warning "Application may not be responding correctly (HTTP $HTTP_STATUS)"
fi

# Final status
echo
echo "🎉 Deployment completed!"
echo
echo "📊 Application Status:"
echo "   - Name: $APP_NAME"
echo "   - Port: 3511"
echo "   - URL: https://coma.pw15.com"
echo "   - Logs: $LOGS_DIR"
echo
echo "📋 Useful Commands:"
echo "   pm2 status          - Check PM2 processes"
echo "   pm2 logs $APP_NAME  - View application logs"
echo "   pm2 restart $APP_NAME - Restart application"
echo "   pm2 stop $APP_NAME  - Stop application"
echo "   sudo nginx -s reload - Reload Nginx configuration"
echo
print_status "WeChat Login System is now running at https://coma.pw15.com"