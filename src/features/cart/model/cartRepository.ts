import { getDatabase } from '@/core/db/database';
import { withDbErrors } from '@/core/errors/AppError';
import { getProductsByIds } from '@/features/catalogue/model/catalogueRepository';
import type { CartItem } from '@/features/cart/model/types';

type CartRow = { line_id: string; product_id: string; size: string | null; quantity: number };

export async function loadCart(userId: string): Promise<CartItem[]> {
  return withDbErrors('loadCart', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<CartRow>(
      'SELECT line_id, product_id, size, quantity FROM cart_items WHERE user_id = ? ORDER BY rowid',
      userId,
    );
    const products = await getProductsByIds([...new Set(rows.map((r) => r.product_id))]);
    return rows.flatMap((row) => {
      const product = products.find((p) => p.id === row.product_id);
      return product ? [{ lineId: row.line_id, product, size: row.size ?? undefined, quantity: row.quantity }] : [];
    });
  });
}

/** Replaces the saved cart with the given items in one transaction. */
export async function saveCart(userId: string, items: CartItem[]): Promise<void> {
  return withDbErrors('saveCart', async () => {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM cart_items WHERE user_id = ?', userId);
      for (const item of items) {
        await db.runAsync(
          'INSERT INTO cart_items (user_id, line_id, product_id, size, quantity) VALUES (?, ?, ?, ?, ?)',
          userId, item.lineId, item.product.id, item.size ?? null, item.quantity,
        );
      }
    });
  });
}
