#!/usr/bin/env bash
# One-time Railway setup. Run it yourself: bash scripts/deploy-railway.sh
# You only approve the browser login. After this, every push to main redeploys.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="juicjaane/hack-hang"
PROJECT="ai-life-copilot"
STEPS=".railway-setup-done"   # one line per finished step, so a rerun resumes

# Railway builds from GitHub, so the hosting files must already be on main there.
git fetch -q origin main
for f in railway.json src/proxy.ts; do
  git cat-file -e "origin/main:$f" 2>/dev/null || { echo "GitHub main is missing $f. Push it first, then rerun."; exit 1; }
done

command -v railway >/dev/null || npm i -g @railway/cli
railway whoami >/dev/null 2>&1 || railway login

did() { grep -qx "$1" "$STEPS" 2>/dev/null; }
step() { local name="$1"; shift; if did "$name"; then echo "skip $name (done)"; else "$@"; echo "$name" >> "$STEPS"; fi; }

if did domain; then
  echo "Already set up. Push to main to redeploy, or delete $STEPS and .railway to start over."
  railway domain
  exit 0
fi

[ -d .railway ] && ! did init && echo init >> "$STEPS"
step init railway init --name "$PROJECT"
step add railway add --repo "$REPO"   # if this fails, give Railway's GitHub app access to the repo and rerun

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

step volume railway volume add --mount-path /app/data
railway redeploy --yes || echo "If no deployment starts, push any commit to main."
step domain railway domain

echo
echo "Done. Open the address above. Username: anything. Password: run  cat .railway-password"
echo "Check in the Railway dashboard that the service deploys from the main branch."
