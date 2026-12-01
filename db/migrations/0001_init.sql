-- Bazari marketplace — initial schema (SQLite)
-- Applied automatically on first connection by lib/db.ts.
-- Timestamps are ISO-8601 UTC strings (strftime with 'Z') so they parse in JS.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash   TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  phone           TEXT,
  role            TEXT NOT NULL DEFAULT 'customer'
                  CHECK (role IN ('customer', 'seller', 'admin')),
  status          TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'suspended')),
  locale          TEXT NOT NULL DEFAULT 'ka' CHECK (locale IN ('ka','en','ru')),
  contact_prefs   TEXT NOT NULL DEFAULT '{}',
  last_login_at   TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent  TEXT,
  ip_hash     TEXT,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reset_user ON password_reset_tokens(user_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL COLLATE NOCASE,
  ip_hash     TEXT,
  success     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_lookup ON login_attempts(email, created_at);

-- Binary image store. Images are validated on upload and served read-only
-- through /api/images/[id]; nothing is written to the public filesystem.
CREATE TABLE IF NOT EXISTS images (
  id          TEXT PRIMARY KEY,
  mime        TEXT NOT NULL,
  data        BLOB NOT NULL,
  size        INTEGER NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS seller_profiles (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  slug                 TEXT NOT NULL UNIQUE,
  business_name        TEXT NOT NULL,
  seller_type          TEXT NOT NULL
                       CHECK (seller_type IN ('company','individual_entrepreneur','registered_business','online_store','retail_store','independent_individual','service_provider','other')),
  description          TEXT,
  legal_name           TEXT,
  tax_id               TEXT,
  logo_image_id        TEXT REFERENCES images(id),
  cover_image_id       TEXT REFERENCES images(id),
  phone                TEXT,
  whatsapp             TEXT,
  email                TEXT,
  website              TEXT,
  facebook             TEXT,
  instagram            TEXT,
  region               TEXT,
  city                 TEXT,
  address              TEXT,
  service_areas        TEXT,
  hours_json           TEXT,
  verification_status  TEXT NOT NULL DEFAULT 'unverified'
                       CHECK (verification_status IN ('unverified','pending','verified','rejected')),
  verified_at          TEXT,
  status               TEXT NOT NULL DEFAULT 'active'
                       CHECK (status IN ('active','suspended')),
  is_demo              INTEGER NOT NULL DEFAULT 0,
  profile_views        INTEGER NOT NULL DEFAULT 0,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_sellers_status ON seller_profiles(status, verification_status);
CREATE INDEX IF NOT EXISTS idx_sellers_region ON seller_profiles(region);

CREATE TABLE IF NOT EXISTS seller_verifications (
  id             TEXT PRIMARY KEY,
  seller_id      TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','approved','rejected')),
  legal_name     TEXT,
  tax_id         TEXT,
  contact_note   TEXT,
  document_note  TEXT,
  submitted_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_by    TEXT REFERENCES users(id),
  reviewed_at    TEXT,
  decision_note  TEXT
);
CREATE INDEX IF NOT EXISTS idx_verifications_seller ON seller_verifications(seller_id, submitted_at);

CREATE TABLE IF NOT EXISTS categories (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  parent_id   TEXT REFERENCES categories(id) ON DELETE CASCADE,
  icon        TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id, sort_order);

CREATE TABLE IF NOT EXISTS category_translations (
  category_id  TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  locale       TEXT NOT NULL CHECK (locale IN ('ka','en','ru')),
  name         TEXT NOT NULL,
  PRIMARY KEY (category_id, locale)
);

CREATE TABLE IF NOT EXISTS listings (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  seller_id       TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  category_id     TEXT NOT NULL REFERENCES categories(id),
  listing_type    TEXT NOT NULL
                  CHECK (listing_type IN ('product','service','accommodation','business','restaurant','event')),
  title           TEXT NOT NULL,
  description     TEXT NOT NULL,
  translations    TEXT,
  brand           TEXT,
  item_condition  TEXT,
  price           REAL,
  price_max       REAL,
  currency        TEXT NOT NULL DEFAULT 'GEL',
  price_note      TEXT,
  availability    TEXT,
  region          TEXT,
  city            TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('draft','pending','published','rejected','archived')),
  moderation_note TEXT,
  is_featured     INTEGER NOT NULL DEFAULT 0,
  featured_until  TEXT,
  is_demo         INTEGER NOT NULL DEFAULT 0,
  views_count     INTEGER NOT NULL DEFAULT 0,
  clicks_count    INTEGER NOT NULL DEFAULT 0,
  inquiries_count INTEGER NOT NULL DEFAULT 0,
  published_at    TEXT,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category_id, status);
CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_listings_price ON listings(price);
CREATE INDEX IF NOT EXISTS idx_listings_region ON listings(region);

CREATE TABLE IF NOT EXISTS listing_images (
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  image_id    TEXT NOT NULL REFERENCES images(id) ON DELETE CASCADE,
  sort_order  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_listing_images ON listing_images(listing_id, sort_order);

CREATE TABLE IF NOT EXISTS listing_attributes (
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  value       TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_listing_attributes ON listing_attributes(listing_id, sort_order);

CREATE TABLE IF NOT EXISTS favorites (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, listing_id)
);
CREATE INDEX IF NOT EXISTS idx_favorites_listing ON favorites(listing_id);

CREATE TABLE IF NOT EXISTS seller_follows (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id   TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, seller_id)
);

CREATE TABLE IF NOT EXISTS recently_viewed (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  viewed_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS listing_views (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  seller_id     TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  visitor_hash  TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_listing_views_listing ON listing_views(listing_id, created_at);
CREATE INDEX IF NOT EXISTS idx_listing_views_seller ON listing_views(seller_id, created_at);

-- Every outbound connection action (website, whatsapp, phone, email, inquiry)
-- is a referral click. This is the marketplace's conversion unit.
CREATE TABLE IF NOT EXISTS seller_views (
  id            TEXT PRIMARY KEY,
  seller_id     TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  visitor_hash  TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_seller_views ON seller_views(seller_id, created_at);

CREATE TABLE IF NOT EXISTS referral_clicks (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  seller_id     TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  channel       TEXT NOT NULL
                CHECK (channel IN ('website','whatsapp','phone','email','inquiry','map')),
  visitor_hash  TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_referral_clicks_listing ON referral_clicks(listing_id, created_at);
CREATE INDEX IF NOT EXISTS idx_referral_clicks_seller ON referral_clicks(seller_id, created_at);
CREATE INDEX IF NOT EXISTS idx_referral_clicks_channel ON referral_clicks(channel, created_at);

CREATE TABLE IF NOT EXISTS inquiries (
  id           TEXT PRIMARY KEY,
  listing_id   TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  seller_id    TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
  from_name    TEXT NOT NULL,
  from_email   TEXT NOT NULL,
  from_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  from_phone   TEXT,
  message      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','archived')),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  read_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_inquiries_seller ON inquiries(seller_id, created_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_listing ON inquiries(listing_id);

CREATE TABLE IF NOT EXISTS listing_reports (
  id                TEXT PRIMARY KEY,
  listing_id        TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reporter_user_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
  reporter_email    TEXT,
  reason            TEXT NOT NULL,
  details           TEXT,
  status            TEXT NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open','resolved','dismissed')),
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_by       TEXT REFERENCES users(id),
  resolved_at       TEXT
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON listing_reports(status, created_at);

-- Reviews are modelled but disabled by default (site setting reviews_enabled=0).
-- No rating is shown anywhere until genuine reviews are collected and moderated.
CREATE TABLE IF NOT EXISTS reviews (
  id          TEXT PRIMARY KEY,
  listing_id  TEXT REFERENCES listings(id) ON DELETE CASCADE,
  seller_id   TEXT REFERENCES seller_profiles(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT,
  status      TEXT NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','published','rejected')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reviews_seller ON reviews(seller_id, status);

CREATE TABLE IF NOT EXISTS advertisements (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  subtitle    TEXT,
  image_id    TEXT REFERENCES images(id),
  href        TEXT,
  placement   TEXT NOT NULL DEFAULT 'home_mid'
              CHECK (placement IN ('home_mid','search_sidebar','footer')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  starts_at   TEXT,
  ends_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS banners (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  subtitle    TEXT,
  cta_label   TEXT,
  image_id    TEXT REFERENCES images(id),
  href        TEXT,
  placement   TEXT NOT NULL DEFAULT 'home_hero'
              CHECK (placement IN ('home_hero','home_promo','seller_sidebar')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   INTEGER NOT NULL DEFAULT 1,
  is_demo     INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS featured_listings (
  id          TEXT PRIMARY KEY,
  listing_id  TEXT NOT NULL UNIQUE REFERENCES listings(id) ON DELETE CASCADE,
  starts_at   TEXT,
  ends_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id           TEXT PRIMARY KEY,
  actor_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_email  TEXT,
  action       TEXT NOT NULL,
  entity_type  TEXT NOT NULL,
  entity_id    TEXT,
  meta         TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON admin_activity_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  subject     TEXT NOT NULL,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
