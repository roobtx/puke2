#!/usr/bin/expect -f

set timeout 300
spawn ssh work@coma.pw15.com

expect {
    "yes/no" {
        send "yes\r"
        exp_continue
    }
    "password:" {
        send "T!T@n1130\r"
    }
}

expect "$ "

# Run deployment commands
send "cd /home/work/www/coma\r"
expect "$ "

send "npm install --prefix card-game-frontend\r"
expect "$ "

send "npm install --prefix card-game-backend\r"
expect "$ "

send "npm run build --prefix card-game-frontend\r"
expect "$ "

send "npm run build --prefix card-game-backend\r"
expect "$ "

send "pm2 delete all || true\r"
expect "$ "

send "pm2 start ecosystem.config.js\r"
expect "$ "

send "pm2 save\r"
expect "$ "

send "pm2 ls\r"
expect "$ "

send "exit\r"
expect eof

puts "\nDeployment completed!"