# MANZOOR on Cloudflare (Pages / Workers + D1 + R2 10 GB Free Tier)

This project is configured to run entirely on Cloudflare's free tier:

| Component | Cloudflare Service | Free Tier |
| --- | --- | --- |
| Frontend Hosting | Cloudflare Workers Static Assets / Cloudflare Pages (`dist/public`) | Unlimited requests & bandwidth ($0/mo) |
| Backend API | Cloudflare Workers (`cloudflare/worker.ts`) | 100,000 requests/day ($0/mo) |
| Database | Cloudflare D1 (`manzoor-db`) | 5M reads + 100k writes/day ($0/mo) |
| Image Storage | Cloudflare R2 (`manzoor-media`) | 10 GB storage, $0 egress bandwidth |
| SSL & DDoS | Cloudflare Automatic SSL | Free ($0/mo) |

## 1. Local Development (Cloudflare Stack)

```powershell
# Apply D1 database migrations locally
npm run cf:d1:migrate:local

# Sync public/images/* into the local R2 bucket
npm run cf:r2:sync:local

# Build frontend + start local Cloudflare Worker (serves frontend, /api/v1/*, /media/*, /health)
npm run cf:dev
```

## 2. Production Deployment Steps

### Step A — Log in to Cloudflare
```powershell
npx wrangler login
```

### Step B — Create D1 Database & Update `wrangler.jsonc`
```powershell
npx wrangler d1 create manzoor-db
```
Copy the returned `database_id` UUID into `wrangler.jsonc` under `d1_databases[0].database_id`, then apply remote migrations:
```powershell
npm run cf:d1:migrate:remote
```

### Step C — Create R2 Bucket (10 GB Free Tier) & Sync Images
```powershell
npx wrangler r2 bucket create manzoor-media
npm run cf:r2:sync:remote
```
Optional: In Cloudflare Dashboard → **R2 → manzoor-media → Settings → Public access**, attach a custom domain (e.g. `https://media.manzoor.com.bd`) and set `R2_PUBLIC_URL` in `wrangler.jsonc` (and `VITE_MEDIA_BASE_URL` if deploying frontend separately on Cloudflare Pages). If left empty, images are served directly via `/media/<key>` from the Worker with long-term immutable caching and zero egress fees.

### Step D — Set Admin API Secret
```powershell
npx wrangler secret put ADMIN_API_TOKEN
```

### Step E — Build & Deploy
```powershell
npm run cf:release
```

`npm run cf:release` applies any pending remote D1 migrations and deploys `dist/public` static assets, Workers API, and bindings together to Cloudflare. You can also run `npm run cf:deploy` if migrations are already applied.

### Automated Deployment on Push to `main` (GitHub Actions)
`.github/workflows/frontend.yml` verifies every push and pull request across all project files (TypeScript, Vite build, local D1 migrations, Wrangler dry-run, and Django backend tests) and automatically runs remote D1 migrations + `npm run cf:deploy` on pushes to `main` once you add these repository secrets under **GitHub → Settings → Secrets and variables → Actions**:
- `CLOUDFLARE_API_TOKEN` — Cloudflare API token with **Workers Scripts: Edit** and **D1: Edit** permissions.
- `CLOUDFLARE_ACCOUNT_ID` — (Optional) Your Cloudflare Account ID if your token spans multiple accounts.

### Cloudflare MCP (AI Agent Integration)
This repository ships project-level MCP configurations (`.mcp.json` and `.vscode/mcp.json`) for Cloudflare's official API MCP server (`https://mcp.cloudflare.com/mcp`, covering Workers, D1, R2, DNS, and Cloudflare docs) plus the `mcp-remote` bridge (`npm run mcp:cloudflare`) for stdio-only clients. Authenticate via OAuth when prompted by your IDE or MCP client.

### Optional: Hosting Frontend Separately on Cloudflare Pages
If you prefer connecting GitHub directly to **Cloudflare Pages** for the frontend:
- **Build command:** `npm run build`
- **Build output directory:** `dist/public`
- **Environment variables:**
  - `VITE_API_BASE_URL=https://<your-worker-domain>/api/v1`
  - `VITE_MEDIA_BASE_URL=https://<your-r2-public-domain>` (optional)
- Set `ALLOWED_ORIGINS` in `wrangler.jsonc` to your Pages / custom domain URL (e.g. `https://manzoor.com.bd`).

## 3. API & R2 Media Endpoints

### Public
- `GET /health/` — D1 + R2 readiness check
- `GET /api/v1/brand/` — Homepage editorial content from D1
- `GET /api/v1/collections/` — Published collection entries from D1
- `POST /api/v1/inquiries/` — Contact inquiry submission (honeypot + 5/hour/IP rate limit in D1)
- `GET /media/<key>` — Public R2 image delivery (zero egress, `ETag` + `304`, immutable caching)

### Staff Admin (`Authorization: Bearer <ADMIN_API_TOKEN>`)
- `GET / PUT /api/v1/admin/brand/` — Read/update homepage content
- `GET / POST /api/v1/admin/collections/` — List/create collection entries
- `PUT / DELETE /api/v1/admin/collections/<slug>/` — Update/delete a collection entry
- `GET /api/v1/admin/inquiries/` & `PATCH /api/v1/admin/inquiries/<id>/` — View inquiries and update status
- `GET /api/v1/admin/media/` — List R2 objects & storage usage against the 10 GB free tier
- `POST /api/v1/admin/media/` — Upload image (`multipart/form-data` field `file`, max 10 MB) to R2
- `DELETE /api/v1/admin/media/<key>` — Remove an object from R2
