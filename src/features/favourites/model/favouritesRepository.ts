import { getDatabase } from '@/core/db/database';
import { withDbErrors } from '@/core/errors/AppError';
import { getProductsByIds } from '@/features/catalogue/model/catalogueRepository';
import type { Product } from '@/features/catalogue/model/types';

export async function loadFavourites(userId: string): Promise<Product[]> {
  return withDbErrors('loadFavourites', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ product_id: string }>(
      'SELECT product_id FROM favourites WHERE user_id = ? ORDER BY added_at DESC',
      userId,
    );
    const products = await getProductsByIds(rows.map((r) => r.product_id));
    // keep the "most recently saved first" order from the query
    return rows.flatMap((r) => products.filter((p) => p.id === r.product_id));
  });
}

export async function addFavourite(userId: string, productId: string): Promise<void> {
  return withDbErrors('addFavourite', async () => {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT OR IGNORE INTO favourites (user_id, product_id, added_at) VALUES (?, ?, ?)',
      userId, productId, new Date().toISOString(),
    );
  });
}

export async function removeFavourite(userId: string, productId: string): Promise<void> {
  return withDbErrors('removeFavourite', async () => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM favourites WHERE user_id = ? AND product_id = ?', userId, productId);
  });
}
