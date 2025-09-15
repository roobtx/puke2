#!/usr/bin/expect -f

set timeout 300
set host "coma.pw15.com"
set user "work"
set password "T!T@n1130"
set remote_dir "/home/work/www/coma"

# Test connection first
spawn ssh $user@$host "echo 'Connection test'"
expect {
    "yes/no" { send "yes\r"; exp_continue }
    "password:" { send "$password\r" }
}
expect eof

puts "Starting deployment process..."

# Create remote directory
spawn ssh $user@$host "mkdir -p $remote_dir"
expect {
    "password:" { send "$password\r" }
}
expect eof

# Sync files
spawn rsync -avz --exclude node_modules --exclude .git --exclude .next /mnt/c/Puke2/ $user@$host:$remote_dir/
expect {
    "password:" { send "$password\r" }
}
expect eof

# Run deployment script
spawn ssh $user@$host "cd $remote_dir && SUDO_PASS='$password' bash scripts/deploy_on_ubuntu.sh"
expect {
    "password:" { send "$password\r" }
}
expect eof

# Configure nginx
spawn ssh $user@$host "echo '$password' | sudo -S cp $remote_dir/deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf && echo '$password' | sudo -S nginx -t && echo '$password' | sudo -S systemctl reload nginx"
expect {
    "password:" { send "$password\r" }
}
expect eof

# Init database
spawn ssh $user@$host "curl -sS -X POST https://coma.pw15.com/api/init-db"
expect {
    "password:" { send "$password\r" }
}
expect eof

puts "Deployment completed!"