#!/usr/bin/env bash
# One-time Railway setup. Run it yourself: bash scripts/deploy-railway.sh
# You only approve the browser login. After this, every push to main redeploys.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="juicjaane/hack-hang"
PROJECT="ai-life-copilot"
DONE=".railway-setup-done"

command -v railway >/dev/null || npm i -g @railway/cli
railway whoami >/dev/null 2>&1 || railway login

if [ -f "$DONE" ]; then
  echo "Already set up. Push to main to redeploy, or delete $DONE to start a new project."
  railway domain
  exit 0
fi

railway init --name "$PROJECT"
railway add --repo "$REPO"      # needs Railway's GitHub app to have access to the repo

set_secret() { printf '%s' "$2" | railway variable set "$1" --stdin --skip-deploys >/dev/null && echo "set $1"; }

# Password for the hosted site, generated here and kept only on this computer and in Railway.
[ -f .railway-password ] || (umask 077; openssl rand -hex 12 > .railway-password)
set_secret APP_PASSWORD "$(cat .railway-password)"

# Copy optional keys from .env.local if you have them.
from_env() { [ -f .env.local ] && sed -n "s/^$1=//p" .env.local | head -1 | sed 's/^["'\'']//; s/["'\'']$//' || true; }
for key in ANTHROPIC_API_KEY AUTH_SECRET AUTH_GOOGLE_ID AUTH_GOOGLE_SECRET; do
  value="$(from_env "$key")"
  if [ -n "$value" ]; then set_secret "$key" "$value"; fi
done

railway volume add --mount-path /app/data
railway redeploy --yes || echo "If no deployment is running, push any commit to main to start one."
railway domain
touch "$DONE"

echo
echo "Done. Open the address above. Username: anything. Password: run  cat .railway-password"
