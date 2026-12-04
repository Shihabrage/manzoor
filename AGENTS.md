# MANZOOR Repository Guidelines

## Deployment & Live Auto-Update Workflow
- **Push directly to `main` (no GitHub PRs required).**
- Every push to `main` automatically runs verification, applies any new Cloudflare D1 migrations (`cloudflare/migrations/*.sql`), deploys the Cloudflare Worker + static assets to `https://manzoorbd.com/`, and verifies `https://manzoorbd.com/health`.
- Before pushing to `main`, always run `npm run verify` (and `DJANGO_DEBUG=true DJANGO_SECRET_KEY=local-test .venv/bin/python manage.py test` from `backend/` if backend files changed).
- You can run `npm run live -- "commit message"` to verify, commit, push straight to `main`, and watch the live deployment complete.

## Brand & Architecture Rules
- **No price discounts or slash-outs** anywhere in copy, UI, or API (`compare_at_price` stays `null`).
- **Strict category isolation**: only 3 storefront categories (`Handbags`, `Jewelry & Accessories`, `Hijab & Scarves`).
- **Official brand contact email**: `hello@manzoorbd.com`.
- **No AI-generated human portraits** — use pure still-life product photography or real client-provided photography only.
- **Never commit secrets, API keys, or tokens** to the repository.
