# Vishvambhara E-Paper

- `prototypes/` — clickable design directions A/B/C (open `prototypes/index.html`). **Direction B chosen.**
- `server/` — API + PDF pipeline, and `server/web/` — the Direction B public site and admin panel (vanilla JS modules, served by the same Express app).

## Run the API locally
```powershell
cd server
npm install
$env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="change-me-please"   # seeds the first super admin
npm start        # http://localhost:3000 ; embedded Postgres (PGlite) + local disk in ./data
npm test         # 14 tests: 1/8/24-page PDF splitting + API/permissions/publishing/tracking/OG
node test/seed.mjs   # optional: sample PDFs (1/8/12/24 pages) in server/data/samples
```

## Environment variables
| Var | Default | Notes |
|---|---|---|
| `PORT` | 3000 | |
| `JWT_SECRET` | dev value | **required in production** (also signs media URLs) |
| `DATABASE_URL` | empty | empty = embedded PGlite in `DATA_DIR`; set for real PostgreSQL |
| `DATA_DIR` | `./data` | PDFs, page images, dev DB |
| `MAX_PDF_MB` | 200 | upload limit |
| `RENDER_DPI` | 150 | page raster resolution |
| `SIGNED_URL_TTL_S` | 900 | lifetime of admin media links |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | — | first super admin, only if no users exist |

## Standalone public file
`cd server && npm run build:public` writes `dist/epaper-public.html` — the whole public site in one file (CSS, JS, fonts link). Open it directly (double-click): with no API it runs in **demo mode** with generated sample editions and `#/` routes. If served from the same origin as the API it uses live data instead.

## Using it
Open `http://localhost:3000/` (public) and `/admin` (sign in with the seeded super admin). Deep links work: `/edition/2026-12-03/page/7`, with per-page Open Graph tags injected server-side for published pages only.

## API
Public: `GET /api/editions?month=YYYY-MM`, `GET /api/editions/:date`, `GET /api/search?q=`, `GET /api/pages/:slug`, `GET /media/:edition/:page/(image|thumb)`.
Unpublished editions return 404 publicly; admin sees them through signed, expiring media URLs.
Admin (Bearer token from `POST /api/auth/login`): upload, list/get, patch, delete editions; `POST .../status` (published/scheduled/ready/draft); page reorder/delete/rotate; static pages; users (super admin); audit log (super admin).
Roles: super_admin = all; editor = upload/edit/publish; reviewer = view + publish/unpublish (approve), no upload/edit.

## Deployment
Not done yet. Also open: 2FA, password reset (needs an email provider), resumable (tus) uploads, a real CAPTCHA on the contact form (honeypot + rate limit for now), analytics-ID injection, Lighthouse/accessibility audit, load test with 40-page editions. Needs: Dockerfile, real PostgreSQL (`DATABASE_URL`), S3-compatible storage (replace `src/storage.js`), CDN, HTTPS, backups.
