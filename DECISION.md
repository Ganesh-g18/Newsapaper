# Design direction decision

| Item | Choice |
|---|---|
| Public site direction | _A / B / C / mix: ______ (e.g. "B public, A admin tables")_ |
| Admin direction | _A / B / C_ |
| Reviewed by / date | |
| Changes requested | |

## Open choices needed before the build phase (irreversible, so the client decides)
- Database engine (proposed: PostgreSQL)
- Hosting / object storage / CDN (proposed: S3-compatible bucket + CDN)
- Backend stack (proposed: Node.js + NestJS) and frontend (proposed: Next.js + TypeScript)
- Whether OCR / full-text search ships in v1

## Recorded decisions
- **Direction B (Modern Digital)** chosen for public site and admin.
- Stack used for the build slice (brief's proposals; confirm or change): PostgreSQL (embedded PGlite for dev/tests), Node.js + Express, JWT auth, local-disk storage behind a swappable interface, in-process job queue.
- PDF rasterising: `pdfjs-dist` + `@napi-rs/canvas` + Sharp (no Poppler install needed). Hosting provider: **still open**.
