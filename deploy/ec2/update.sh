#!/usr/bin/env bash
# Build and (re)start PingBoard on the EC2 server. Use for the first start and every update.
# Run on the server:  bash /opt/pingboard/deploy/ec2/update.sh
set -euo pipefail

APP_DIR=/opt/pingboard
ENV_FILE=/etc/pingboard/pingboard.env

# Run a command as the unprivileged 'pingboard' user.
as_app() { sudo runuser -u pingboard -- bash -c "cd $APP_DIR && $*"; }
# Same, but with the production env loaded. Root reads the protected file; the app user never needs sudo.
as_app_with_env() { sudo bash -c "set -a && . $ENV_FILE && set +a && runuser -u pingboard -- bash -c 'cd $APP_DIR && $*'"; }

echo "==> Pull latest code"
as_app "git pull --ff-only"

echo "==> Install dependencies"
as_app "corepack pnpm install --frozen-lockfile"

echo "==> Build (Prisma client + Next.js production build)"
as_app_with_env "corepack pnpm turbo run build --filter=@pingboard/web..."

echo "==> Apply database migrations (only adds what's missing)"
as_app_with_env "cd packages/db && corepack pnpm db:deploy"

echo "==> Install/refresh the systemd service and restart"
sudo cp "$APP_DIR/deploy/ec2/pingboard.service" /etc/systemd/system/pingboard.service
sudo systemctl daemon-reload
sudo systemctl enable pingboard >/dev/null
sudo systemctl restart pingboard

sleep 5
if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then
  echo "==> PingBoard is up (health check OK)"
else
  echo "!! Health check failed. Logs:  sudo journalctl -u pingboard -n 100 --no-pager"
  exit 1
fi
