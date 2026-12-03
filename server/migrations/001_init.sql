CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin','editor','reviewer')), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS editions (
  id SERIAL PRIMARY KEY, date DATE NOT NULL, name TEXT NOT NULL DEFAULT 'Main', title TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded','processing','ready','scheduled','published','draft','failed')),
  publish_at TIMESTAMPTZ, published_at TIMESTAMPTZ, pdf_key TEXT, progress INT NOT NULL DEFAULT 0, page_count INT NOT NULL DEFAULT 0,
  error TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (date, name));
CREATE TABLE IF NOT EXISTS pages (
  id SERIAL PRIMARY KEY, edition_id INT NOT NULL REFERENCES editions(id) ON DELETE CASCADE, page_no INT NOT NULL,
  image_key TEXT NOT NULL, thumb_key TEXT NOT NULL, ocr_text TEXT NOT NULL DEFAULT '', rotation INT NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS pages_ed ON pages(edition_id, page_no);
CREATE TABLE IF NOT EXISTS static_pages (slug TEXT PRIMARY KEY, title_te TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '', body_te TEXT NOT NULL DEFAULT '', body_en TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_logs (id SERIAL PRIMARY KEY, user_email TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', at TIMESTAMPTZ NOT NULL DEFAULT now());
