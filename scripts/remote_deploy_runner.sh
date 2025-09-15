#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   SERVER_HOST=coma.pw15.com SERVER_USER=work SERVER_PASS='yourpass' bash scripts/remote_deploy_runner.sh
# Requires: sshpass, rsync, ssh

SERVER_HOST=${SERVER_HOST:-coma.pw15.com}
SERVER_USER=${SERVER_USER:-work}
SERVER_PASS=${SERVER_PASS:-}
REMOTE_DIR=/home/work/www/coma

if [ -z "$SERVER_PASS" ]; then
  echo "ERROR: SERVER_PASS not set" >&2
  exit 1
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "Installing sshpass (sudo may prompt for password)" >&2
  sudo apt-get update -y && sudo apt-get install -y sshpass
fi

echo "==> Creating remote directory ${REMOTE_DIR}"
sshpass -p "$SERVER_PASS" ssh -o StrictHostKeyChecking=no ${SERVER_USER}@${SERVER_HOST} "mkdir -p ${REMOTE_DIR} && sudo chown -R ${SERVER_USER}:${SERVER_USER} ${REMOTE_DIR} || true"

echo "==> Syncing repository to remote"
rsync -az --delete \
  --exclude node_modules \
  --exclude .git \
  --exclude .next \
  ./ ${SERVER_USER}@${SERVER_HOST}:${REMOTE_DIR}/

echo "==> Running remote deploy script"
sshpass -p "$SERVER_PASS" ssh ${SERVER_USER}@${SERVER_HOST} "SUDO_PASS='${SERVER_PASS}' bash ${REMOTE_DIR}/scripts/deploy_on_ubuntu.sh"

echo "==> Copying nginx config and reloading"
sshpass -p "$SERVER_PASS" ssh ${SERVER_USER}@${SERVER_HOST} "echo '${SERVER_PASS}' | sudo -S cp ${REMOTE_DIR}/deploy/nginx/coma.conf.sample /etc/nginx/sites-enabled/coma.conf && echo '${SERVER_PASS}' | sudo -S nginx -t && echo '${SERVER_PASS}' | sudo -S systemctl reload nginx"

echo "==> Triggering DB init (idempotent)"
sshpass -p "$SERVER_PASS" ssh ${SERVER_USER}@${SERVER_HOST} "curl -sS -X POST https://coma.pw15.com/api/init-db || true"

echo "==> Remote deployment done."
