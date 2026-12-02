#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 24.04 EC2 instance for PingBoard.
# Run on the server:  bash setup.sh https://github.com/YOUR_USER/YOUR_REPO.git
# Safe to re-run: every step checks whether it's already done.
set -euo pipefail

REPO_URL="${1:?Usage: bash setup.sh <git repo URL>}"
APP_DIR=/opt/pingboard

echo "==> System packages (git, nginx, certbot)"
sudo apt-get update -y
sudo apt-get install -y git nginx certbot python3-certbot-nginx curl ca-certificates

echo "==> Node.js 24 (NodeSource) + corepack (pnpm)"
if ! command -v node >/dev/null || [[ "$(node -v)" != v24* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
sudo corepack enable

echo "==> 2 GB swap (small instances run out of memory during 'next build')"
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> App user + code"
id pingboard >/dev/null 2>&1 || sudo useradd --system --create-home --shell /usr/sbin/nologin pingboard
if [ ! -d "$APP_DIR/.git" ]; then
  sudo git clone "$REPO_URL" "$APP_DIR"
fi
sudo chown -R pingboard:pingboard "$APP_DIR"

echo "==> RDS TLS certificate bundle"
sudo mkdir -p /etc/pingboard
sudo curl -fsSL -o /etc/pingboard/rds-global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
sudo chmod 644 /etc/pingboard/rds-global-bundle.pem

if [ ! -f /etc/pingboard/pingboard.env ]; then
  sudo cp "$APP_DIR/deploy/ec2/pingboard.env.example" /etc/pingboard/pingboard.env
  sudo chmod 600 /etc/pingboard/pingboard.env
  echo
  echo "!! Fill in /etc/pingboard/pingboard.env now:  sudo nano /etc/pingboard/pingboard.env"
  echo "!! Then run:  bash $APP_DIR/deploy/ec2/update.sh"
  exit 0
fi

echo "==> Setup done. Build + start with:  bash $APP_DIR/deploy/ec2/update.sh"
