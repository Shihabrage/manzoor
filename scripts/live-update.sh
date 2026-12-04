#!/usr/bin/env bash
set -euo pipefail

# One-command live auto-update straight to main (no PRs required).
# Usage: npm run live -- "short description of update"

MSG="${1:-chore: live update to manzoorbd.com}"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [ "$BRANCH" != "main" ]; then
  echo "Switching to main branch..."
  git checkout main
fi

echo "==> Running local verification (typecheck, build, local D1 migrations, dry-run)..."
npm run verify

if [ -n "$(git status --porcelain)" ]; then
  echo "==> Committing changes directly to main..."
  git add -A
  git commit -m "$MSG"
fi

echo "==> Pulling latest main (rebase if needed) & pushing directly to origin/main..."
git pull --rebase origin main
git push origin main

echo "==> Pushed to main! Cloudflare auto-deploy is now updating https://manzoorbd.com/..."

if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  sleep 4
  RUN_ID="$(gh run list --branch main --workflow "frontend.yml" --limit 1 --json databaseId -q '.[0].databaseId' || true)"
  if [ -n "$RUN_ID" ]; then
    echo "==> Watching live deployment run #$RUN_ID..."
    gh run watch "$RUN_ID" --exit-status
    echo "==> Live update complete: https://manzoorbd.com/"
  fi
fi
