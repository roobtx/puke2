#!/bin/bash
# Alternative deployment script using password file

SERVER_HOST="coma.pw15.com"
SERVER_USER="work"
SERVER_PASS="T!T@n1130"
REMOTE_DIR="/home/work/www/coma"
LOCAL_DIR="/mnt/c/Puke2"

echo "Testing SSH connection..."
# Try with password authentication disabled warnings
export SSHPASS="$SERVER_PASS"

# First attempt - direct sshpass
echo "Attempting connection with sshpass..."
sshpass -e ssh -o StrictHostKeyChecking=no -o PreferredAuthentications=password -o PubkeyAuthentication=no $SERVER_USER@$SERVER_HOST "echo 'Connected successfully'"

if [ $? -ne 0 ]; then
    echo "Direct sshpass failed. Trying alternative method..."

    # Create a temporary script for rsync
    cat > /tmp/rsync_deploy.sh << 'EOF'
#!/bin/bash
cd /mnt/c/Puke2

# Create tar archive excluding unnecessary files
tar czf /tmp/deploy.tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='.next' \
    --exclude='logs' \
    .

# Display instructions for manual deployment
echo "==========================================="
echo "Manual Deployment Instructions:"
echo "==========================================="
echo ""
echo "1. Transfer the archive manually:"
echo "   scp /tmp/deploy.tar.gz work@coma.pw15.com:/tmp/"
echo ""
echo "2. SSH into the server:"
echo "   ssh work@coma.pw15.com"
echo ""
echo "3. Extract and deploy:"
echo "   cd /home/work/www"
echo "   mkdir -p coma"
echo "   cd coma"
echo "   tar xzf /tmp/deploy.tar.gz"
echo "   bash scripts/deploy_on_ubuntu.sh"
echo ""
echo "4. Configure nginx:"
echo "   sudo cp deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf"
echo "   sudo nginx -t"
echo "   sudo systemctl reload nginx"
echo ""
echo "5. Initialize database:"
echo "   curl -X POST https://coma.pw15.com/api/init-db"
echo ""
echo "Archive created at: /tmp/deploy.tar.gz"
EOF

    bash /tmp/rsync_deploy.sh
else
    echo "Connection successful! Proceeding with automated deployment..."

    # Create remote directory
    sshpass -e ssh $SERVER_USER@$SERVER_HOST "mkdir -p $REMOTE_DIR"

    # Sync files
    cd $LOCAL_DIR
    sshpass -e rsync -avz --exclude node_modules --exclude .git --exclude .next ./ $SERVER_USER@$SERVER_HOST:$REMOTE_DIR/

    # Run deployment
    sshpass -e ssh $SERVER_USER@$SERVER_HOST "cd $REMOTE_DIR && SUDO_PASS='$SERVER_PASS' bash scripts/deploy_on_ubuntu.sh"

    # Configure nginx
    sshpass -e ssh $SERVER_USER@$SERVER_HOST "echo '$SERVER_PASS' | sudo -S cp $REMOTE_DIR/deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf && echo '$SERVER_PASS' | sudo -S nginx -t && echo '$SERVER_PASS' | sudo -S systemctl reload nginx"

    # Init DB
    sshpass -e ssh $SERVER_USER@$SERVER_HOST "curl -X POST https://coma.pw15.com/api/init-db"

    echo "Deployment completed!"
fi