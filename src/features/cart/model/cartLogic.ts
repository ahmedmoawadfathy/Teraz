import type { Product } from '@/features/catalogue/model/types';
import type { CartItem } from '@/features/cart/model/types';

/**
 * Pure cart rules (no React, no database) so they can be unit tested.
 * The CartProvider ViewModel calls these and then saves the result to SQLite.
 */
export const MAX_QUANTITY_PER_LINE = 10;

/** A tie has one line per product; a belt has one line per product + size. */
export function lineIdFor(productId: string, size?: string) {
  return size ? `${productId}-${size}` : productId;
}

export function addLine(items: CartItem[], product: Product, size?: string, quantity = 1): CartItem[] {
  if (!product.inStock) throw new Error(`${product.name} is out of stock.`);
  if (product.sizes && product.sizes.length > 0 && !size) throw new Error('Please choose a size.');
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity must be at least 1.');

  const lineId = lineIdFor(product.id, size);
  const existing = items.find((item) => item.lineId === lineId);
  if (!existing) {
    return [...items, { lineId, product, size, quantity: Math.min(quantity, MAX_QUANTITY_PER_LINE) }];
  }
  return items.map((item) =>
    item.lineId === lineId ? { ...item, quantity: Math.min(item.quantity + quantity, MAX_QUANTITY_PER_LINE) } : item,
  );
}

/** Quantity below 1 removes the line; above the maximum is capped. */
export function setLineQuantity(items: CartItem[], lineId: string, quantity: number): CartItem[] {
  if (quantity < 1) return removeLine(items, lineId);
  const capped = Math.min(Math.floor(quantity), MAX_QUANTITY_PER_LINE);
  return items.map((item) => (item.lineId === lineId ? { ...item, quantity: capped } : item));
}

export function removeLine(items: CartItem[], lineId: string): CartItem[] {
  return items.filter((item) => item.lineId !== lineId);
}

export function cartTotals(items: CartItem[]) {
  return items.reduce(
    (totals, item) => ({
      itemCount: totals.itemCount + item.quantity,
      total: totals.total + item.product.price * item.quantity,
    }),
    { itemCount: 0, total: 0 },
  );
}
