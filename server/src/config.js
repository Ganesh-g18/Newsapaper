export const cfg = {
  port: +process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  databaseUrl: process.env.DATABASE_URL || '', // empty => embedded PGlite (dev/test)
  dataDir: process.env.DATA_DIR || './data',
  maxPdfMb: +process.env.MAX_PDF_MB || 200,
  dpi: +process.env.RENDER_DPI || 150,
  signedUrlTtl: +process.env.SIGNED_URL_TTL_S || 900
};
