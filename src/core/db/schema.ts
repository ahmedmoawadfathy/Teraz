/** Products table DDL (also used by the v1 -> v2 migration to rebuild the table). */
export function productsTable(name: string) {
  return `CREATE TABLE IF NOT EXISTS ${name} (
  id               TEXT PRIMARY KEY NOT NULL,
  name             TEXT NOT NULL,
  category         TEXT NOT NULL CHECK (category IN ('suit', 'tie', 'belt', 'perfume')),
  price            REAL NOT NULL CHECK (price >= 0),
  compare_at_price REAL,
  colour           TEXT NOT NULL,
  style            TEXT NOT NULL,
  description      TEXT NOT NULL,
  image_url        TEXT NOT NULL DEFAULT '',
  occasions        TEXT NOT NULL,           -- JSON array
  sizes            TEXT,                    -- JSON array or NULL
  in_stock         INTEGER NOT NULL DEFAULT 1,
  is_new           INTEGER NOT NULL DEFAULT 0,
  added_at         TEXT NOT NULL
);`;
}

/**
 * SQLite schema (local database storage).
 * Bump SCHEMA_VERSION and add a migration step in database.ts when a table changes.
 */
export const SCHEMA_VERSION = 2;

export const CREATE_TABLES = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY NOT NULL,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone         TEXT NOT NULL DEFAULT '',
  address       TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session (
  id      INTEGER PRIMARY KEY CHECK (id = 1),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

${productsTable('products')}

CREATE TABLE IF NOT EXISTS favourites (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  added_at   TEXT NOT NULL,
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS cart_items (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  line_id    TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size       TEXT,
  quantity   INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  PRIMARY KEY (user_id, line_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY NOT NULL,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_date        TEXT NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('Processing', 'Shipped', 'Out for delivery', 'Delivered')),
  status_updated_at TEXT NOT NULL,
  total_price       REAL NOT NULL,
  delivery_address  TEXT NOT NULL,
  phone             TEXT NOT NULL,
  latitude          REAL NOT NULL,
  longitude         REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  name       TEXT NOT NULL,
  quantity   INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  size       TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
`;

/**
 * v2 (Phase 2 update): suits and perfumes were added. SQLite cannot change a CHECK constraint,
 * so the products table is rebuilt with the new category list and the rows are copied across.
 */
export const MIGRATE_V1_TO_V2 = `
PRAGMA foreign_keys = OFF;
BEGIN;
${productsTable('products_v2')}
INSERT INTO products_v2 SELECT * FROM products;
DROP TABLE products;
ALTER TABLE products_v2 RENAME TO products;
COMMIT;
PRAGMA foreign_keys = ON;
`;
