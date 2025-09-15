#!/usr/bin/env bash
set -euo pipefail

# Use sudo with password if provided via SUDO_PASS
run_sudo() {
  if [ -n "${SUDO_PASS-}" ]; then
    echo "$SUDO_PASS" | sudo -S "$@"
  else
    sudo "$@"
  fi
}

# This script prepares Ubuntu 22.04 for production deployment of the card game.
# It installs Node.js, PM2, builds the apps, and starts them via PM2.
# It also prints an nginx config path to place under /etc/nginx/sites-enabled.

export DEBIAN_FRONTEND=noninteractive
echo "==> Updating apt and installing prerequisites"
run_sudo apt-get update -y
run_sudo apt-get install -y curl gnupg build-essential nginx

if ! command -v node >/dev/null 2>&1; then
  echo "==> Installing Node.js 20.x"
  curl -fsSL https://deb.nodesource.com/setup_20.x | run_sudo -E bash -
  run_sudo apt-get install -y nodejs
fi

echo "==> Installing PM2 globally"
run_sudo npm i -g pm2

BASE_DIR="/home/work/www/coma"
if [ ! -d "$BASE_DIR" ]; then
  echo "==> Creating base directory $BASE_DIR"
  run_sudo mkdir -p "$BASE_DIR"
  run_sudo chown -R "$USER":"$USER" "$BASE_DIR"
fi

echo "==> Assuming repository is already synced to $BASE_DIR"
cd "$BASE_DIR"

echo "==> Installing dependencies (frontend)"
cd card-game-frontend
npm ci

echo "==> Writing frontend .env.local for build-time public env"
cat > .env.local << 'EOF'
NEXT_PUBLIC_API_BASE_URL=https://coma.pw15.com
NEXT_PUBLIC_WEBSOCKET_URL=https://coma.pw15.com
NODE_ENV=production
EOF

echo "==> Installing dependencies (backend)"
cd ../card-game-backend
npm ci

echo "==> Building frontend"
cd ../card-game-frontend
npm run build

echo "==> Building backend"
cd ../card-game-backend
npm run build || true # Next.js build may be a no-op for routes-only APIs

echo "==> Starting PM2 apps from ecosystem.config.js"
cd ..
pm2 start ecosystem.config.js --env production
pm2 save
run_sudo bash -lc "$(pm2 startup | tail -n +1)" || true

echo "==> Nginx: copy deploy/nginx/coma.conf.sample to /etc/nginx/sites-enabled/coma.conf and reload"
echo "sudo cp $BASE_DIR/deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf"
echo "sudo nginx -t && sudo systemctl reload nginx"

echo "==> Initialize database tables once (idempotent):"
echo "curl -X POST https://coma.pw15.com/api/init-db"

echo "==> Deployment steps completed."
