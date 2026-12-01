-- Marketplace commerce layer: carts, addresses, orders, payments, notifications.
-- Applied idempotently together with 0001_init.sql by lib/db.ts.

CREATE TABLE IF NOT EXISTS carts (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id) ON DELETE CASCADE,
  guest_token  TEXT,
  currency     TEXT NOT NULL DEFAULT 'GEL',
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_carts_guest ON carts(guest_token) WHERE guest_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS cart_items (
  id          TEXT PRIMARY KEY,
  cart_id     TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  listing_id  TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (cart_id, listing_id)
);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_listing ON cart_items(listing_id);

CREATE TABLE IF NOT EXISTS addresses (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        TEXT,
  recipient    TEXT NOT NULL,
  phone        TEXT NOT NULL,
  region       TEXT NOT NULL,
  city         TEXT NOT NULL,
  line1        TEXT NOT NULL,
  line2        TEXT,
  postal_code  TEXT,
  is_default   INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id, is_default DESC);

CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,
  order_number      TEXT NOT NULL UNIQUE,
  buyer_id          TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
  payment_status    TEXT NOT NULL DEFAULT 'unpaid'
                    CHECK (payment_status IN ('unpaid','awaiting_payment','paid','failed','refunded')),
  payment_method    TEXT NOT NULL DEFAULT 'cod',
  delivery_method   TEXT NOT NULL DEFAULT 'delivery'
                    CHECK (delivery_method IN ('delivery','pickup')),
  currency          TEXT NOT NULL DEFAULT 'GEL',
  subtotal          REAL NOT NULL DEFAULT 0,
  shipping_total    REAL NOT NULL DEFAULT 0,
  total             REAL NOT NULL DEFAULT 0,
  contact_name      TEXT NOT NULL,
  contact_email     TEXT NOT NULL,
  contact_phone     TEXT NOT NULL,
  shipping_region   TEXT,
  shipping_city     TEXT,
  shipping_line1    TEXT,
  shipping_line2    TEXT,
  shipping_postal   TEXT,
  buyer_note        TEXT,
  is_demo           INTEGER NOT NULL DEFAULT 0,
  placed_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status);

CREATE TABLE IF NOT EXISTS seller_orders (
  id             TEXT PRIMARY KEY,
  order_id       TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_id      TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE RESTRICT,
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled','refunded')),
  subtotal       REAL NOT NULL DEFAULT 0,
  shipping_fee   REAL NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0,
  seller_note    TEXT,
  cancel_reason  TEXT,
  accepted_at    TEXT,
  shipped_at     TEXT,
  delivered_at   TEXT,
  cancelled_at   TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_seller_orders_seller ON seller_orders(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_orders_order ON seller_orders(order_id);

CREATE TABLE IF NOT EXISTS order_items (
  id               TEXT PRIMARY KEY,
  order_id         TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_order_id  TEXT NOT NULL REFERENCES seller_orders(id) ON DELETE CASCADE,
  seller_id        TEXT NOT NULL REFERENCES seller_profiles(id) ON DELETE RESTRICT,
  listing_id       TEXT REFERENCES listings(id) ON DELETE SET NULL,
  title            TEXT NOT NULL,
  image_id         TEXT REFERENCES images(id) ON DELETE SET NULL,
  unit_price       REAL NOT NULL,
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  line_total       REAL NOT NULL,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_seller_order ON order_items(seller_order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_listing ON order_items(listing_id);

CREATE TABLE IF NOT EXISTS order_events (
  id               TEXT PRIMARY KEY,
  order_id         TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_order_id  TEXT REFERENCES seller_orders(id) ON DELETE CASCADE,
  actor_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_role       TEXT NOT NULL,
  type             TEXT NOT NULL,
  message          TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_order_events_seller_order ON order_events(seller_order_id, created_at);

CREATE TABLE IF NOT EXISTS payments (
  id            TEXT PRIMARY KEY,
  order_id      TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider      TEXT NOT NULL,
  provider_ref  TEXT,
  method        TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','succeeded','failed','refunded','cancelled')),
  amount        REAL NOT NULL,
  currency      TEXT NOT NULL DEFAULT 'GEL',
  is_test       INTEGER NOT NULL DEFAULT 0,
  meta          TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_ref ON payments(provider, provider_ref)
  WHERE provider_ref IS NOT NULL;

CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  params      TEXT,
  href        TEXT,
  read_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read_at);
