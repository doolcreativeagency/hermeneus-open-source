#!/usr/bin/env bash
set -euo pipefail

SSH_HOST="${SSH_HOST:-}"
SSH_USER="${SSH_USER:-}"
SSH_PORT="${SSH_PORT:-22}"
APP_DIR="${APP_DIR:-}"
APP_DOMAIN="${APP_DOMAIN:-}"
APP_PORT="${APP_PORT:-3000}"
PM2_APP_NAME="${PM2_APP_NAME:-hermeneus}"
TARBALL="${TARBALL:-/tmp/hermeneus-deploy.tar.gz}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

require_env() {
  local name="$1"
  if [ -z "${!name:-}" ]; then
    echo "Missing required environment variable: $name" >&2
    exit 1
  fi
}

require_env SSH_HOST
require_env APP_DIR

SSH_TARGET="$SSH_HOST"
if [ -n "$SSH_USER" ]; then
  SSH_TARGET="$SSH_USER@$SSH_HOST"
fi

cd "$ROOT_DIR"

echo "Building locally..."
npm run build

echo "Creating tarball..."
export COPYFILE_DISABLE=1
tar czf "$TARBALL" \
  --exclude=node_modules \
  --exclude=.git \
  --exclude=.env \
  --exclude='.env.*' \
  --exclude='*.log' \
  --exclude='.admin-credentials' \
  --exclude='.admin-seeded' \
  --exclude='*.tar.gz' \
  --exclude='*.tgz' \
  .

echo "Uploading package..."
scp -P "$SSH_PORT" "$TARBALL" "$SSH_TARGET:/tmp/hermeneus-deploy.tar.gz"

echo "Deploying on server..."
ssh -p "$SSH_PORT" -o ServerAliveInterval=30 -o ServerAliveCountMax=10 "$SSH_TARGET" \
  "APP_DIR='$APP_DIR' APP_DOMAIN='$APP_DOMAIN' APP_PORT='$APP_PORT' PM2_APP_NAME='$PM2_APP_NAME' bash -s" <<'REMOTE'
set -euo pipefail

mkdir -p "$APP_DIR/logs"

if [ -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env" "$APP_DIR/.env.backup.$(date +%Y%m%d%H%M%S)"
fi

cd "$APP_DIR"
tar xzf /tmp/hermeneus-deploy.tar.gz -C "$APP_DIR"

if ls "$APP_DIR"/.env.backup.* >/dev/null 2>&1; then
  cp "$(ls -t "$APP_DIR"/.env.backup.* | head -1)" "$APP_DIR/.env"
  chmod 600 "$APP_DIR/.env"
fi

export NODE_OPTIONS="--max-old-space-size=512"
export PM2_APP_NAME APP_DIR PORT="$APP_PORT"

LOCK_HASH_FILE="$APP_DIR/.package-lock.hash"
NEW_HASH=$(md5sum package-lock.json 2>/dev/null | awk '{print $1}' || echo "none")
OLD_HASH=$(cat "$LOCK_HASH_FILE" 2>/dev/null || echo "")

if [ "$NEW_HASH" != "$OLD_HASH" ]; then
  echo "Dependencies changed; running npm ci..."
  rm -rf node_modules
  npm ci --omit=dev --no-audit --no-fund --prefer-offline
  echo "$NEW_HASH" > "$LOCK_HASH_FILE"
else
  echo "Dependencies unchanged; skipping npm ci."
fi

npx prisma generate
npx prisma migrate deploy

if [ ! -d .next ]; then
  npm run build
fi

if pm2 describe "$PM2_APP_NAME" >/dev/null 2>&1; then
  pm2 reload "$PM2_APP_NAME" --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

if [ -n "${APP_DOMAIN:-}" ] && command -v caddy >/dev/null 2>&1; then
  if ! grep -q "$APP_DOMAIN" /etc/caddy/Caddyfile; then
    sudo cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.backup.$(date +%Y%m%d%H%M%S)"
    printf '\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$APP_DOMAIN" "$APP_PORT" | sudo tee -a /etc/caddy/Caddyfile >/dev/null
  fi
  sudo caddy validate --config /etc/caddy/Caddyfile
  sudo systemctl reload caddy
fi

rm -f /tmp/hermeneus-deploy.tar.gz 2>/dev/null || true

echo "DEPLOY_OK"
df -h / | tail -1
free -m | head -2
REMOTE

echo "Deployment finished."
