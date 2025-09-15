module.exports = {
  apps: [{
    name: 'wechat-login',
    script: 'backend/server.js',
    cwd: '/home/work/www/coma',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3511
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3511
    },
    log_date_format: 'YYYY-MM-DD HH:mm Z',
    error_file: '/home/work/www/coma/logs/err.log',
    out_file: '/home/work/www/coma/logs/out.log',
    log_file: '/home/work/www/coma/logs/combined.log',
    time: true,
    merge_logs: true,
    max_restarts: 10,
    min_uptime: '10s',
    restart_delay: 4000,
    kill_timeout: 3000,
    wait_ready: true,
    listen_timeout: 3000
  }],

  deploy: {
    production: {
      user: 'work',
      host: 'coma.pw15.com',
      ref: 'origin/main',
      repo: 'git@github.com:username/wechat-login.git',
      path: '/home/work/www/coma',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};