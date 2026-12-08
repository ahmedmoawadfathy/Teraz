import * as SQLite from 'expo-sqlite';
import { AppError } from '@/core/errors/AppError';
import { createSalt, hashPassword } from '@/core/security/password';
import { PRODUCTS } from '@/features/catalogue/model/data';
import { CREATE_TABLES, MIGRATE_V1_TO_V2, SCHEMA_VERSION } from './schema';

const DB_NAME = 'teraz.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Returns the single shared database connection.
 * The first call opens the file, creates the tables and seeds the demo data.
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openAndPrepare().catch((error) => {
      dbPromise = null; // allow a retry on the next call
      throw new AppError('DATABASE', 'The local database could not be opened.', error);
    });
  }
  return dbPromise;
}

async function openAndPrepare() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(CREATE_TABLES);

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version === 0) {
    await seed(db); // brand-new install: tables already have the latest schema
  } else if (version === 1) {
    await db.execAsync(MIGRATE_V1_TO_V2); // existing install from before suits/perfumes
  }
  if (version < SCHEMA_VERSION) {
    await seedProducts(db); // adds any catalogue items that are not in the database yet
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  }
  return db;
}

/** Demo accounts used in the presentation. */
export const DEMO_ACCOUNTS = {
  customer: { id: 'u1', email: 'ahmed@example.com', password: 'password123' },
  admin: { id: 'admin1', email: 'admin@teraz.com', password: 'Admin1234' },
} as const;

/** Inserts catalogue products; existing rows (same id) are left untouched. */
async function seedProducts(db: SQLite.SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const p of PRODUCTS) {
      await db.runAsync(
        `INSERT OR IGNORE INTO products
          (id, name, category, price, compare_at_price, colour, style, description, image_url, occasions, sizes, in_stock, is_new, added_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.id, p.name, p.category, p.price, p.compareAtPrice ?? null, p.colour, p.style, p.description,
        p.imageUrl, JSON.stringify(p.occasions), p.sizes ? JSON.stringify(p.sizes) : null,
        p.inStock ? 1 : 0, p.isNew ? 1 : 0, p.addedAt,
      );
    }
  });
}

/** First launch only: demo accounts and past orders. */
async function seed(db: SQLite.SQLiteDatabase) {
  await db.withTransactionAsync(async () => {

    const customerSalt = createSalt();
    const adminSalt = createSalt();
    await db.runAsync(
      `INSERT OR IGNORE INTO users (id, full_name, email, phone, address, role, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, ?, ?, 'customer', ?, ?, ?)`,
      DEMO_ACCOUNTS.customer.id, 'Ahmed Moawad', DEMO_ACCOUNTS.customer.email, '01001234567',
      '12 Nile Street, Garden City, Cairo', await hashPassword(DEMO_ACCOUNTS.customer.password, customerSalt),
      customerSalt, '2026-09-01T09:00:00.000Z',
    );
    await db.runAsync(
      `INSERT OR IGNORE INTO users (id, full_name, email, phone, address, role, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, ?, ?, 'admin', ?, ?, ?)`,
      DEMO_ACCOUNTS.admin.id, 'Teraz Admin', DEMO_ACCOUNTS.admin.email, '01000000000', 'Teraz Store, Zamalek, Cairo',
      await hashPassword(DEMO_ACCOUNTS.admin.password, adminSalt), adminSalt, '2026-09-01T09:00:00.000Z',
    );

    const pastOrders = [
      { id: 'TRZ-1042', date: '2026-09-28T14:20:00.000Z', status: 'Delivered', total: 1100,
        items: [['t1', 'Navy Silk Tie', 1, 450], ['b1', 'Classic Black Leather Belt', 1, 650]] },
      { id: 'TRZ-1057', date: '2026-10-15T10:05:00.000Z', status: 'Shipped', total: 1040,
        items: [['t3', 'Silver Satin Tie', 2, 520]] },
    ] as const;
    for (const o of pastOrders) {
      await db.runAsync(
        `INSERT OR IGNORE INTO orders (id, user_id, order_date, status, status_updated_at, total_price, delivery_address, phone, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        o.id, DEMO_ACCOUNTS.customer.id, o.date, o.status, o.date, o.total,
        '12 Nile Street, Garden City, Cairo', '01001234567', 30.0366, 31.2306,
      );
      for (const [productId, name, quantity, unitPrice] of o.items) {
        await db.runAsync(
          'INSERT INTO order_items (order_id, product_id, name, quantity, unit_price, size) VALUES (?, ?, ?, ?, ?, NULL)',
          o.id, productId, name, quantity, unitPrice,
        );
      }
    }
  });
}
