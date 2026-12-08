import { getDatabase } from '@/core/db/database';
import { withDbErrors } from '@/core/errors/AppError';
import type { Occasion, Product } from '@/features/catalogue/model/types';

type ProductRow = {
  id: string;
  name: string;
  category: Product['category'];
  price: number;
  compare_at_price: number | null;
  colour: string;
  style: string;
  description: string;
  image_url: string;
  occasions: string;
  sizes: string | null;
  in_stock: number;
  is_new: number;
  added_at: string;
};

function parseList<T>(json: string | null): T[] | undefined {
  if (!json) return undefined;
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? (value as T[]) : undefined;
  } catch {
    return undefined; // a corrupt row should not crash the whole catalogue
  }
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    colour: row.colour,
    style: row.style,
    description: row.description,
    imageUrl: row.image_url,
    occasions: parseList<Occasion>(row.occasions) ?? [],
    sizes: parseList<string>(row.sizes),
    inStock: row.in_stock === 1,
    isNew: row.is_new === 1,
    addedAt: row.added_at,
  };
}

export async function getProducts(): Promise<Product[]> {
  return withDbErrors('getProducts', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProductRow>('SELECT * FROM products ORDER BY rowid');
    return rows.map(mapProduct);
  });
}

export async function getProductById(id: string): Promise<Product | undefined> {
  return withDbErrors('getProductById', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ProductRow>('SELECT * FROM products WHERE id = ?', id);
    return row ? mapProduct(row) : undefined;
  });
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  return withDbErrors('getProductsByIds', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProductRow>(
      `SELECT * FROM products WHERE id IN (${ids.map(() => '?').join(', ')})`,
      ...ids,
    );
    return rows.map(mapProduct);
  });
}

export async function getRelatedProducts(product: Product, limit = 6): Promise<Product[]> {
  return withDbErrors('getRelatedProducts', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProductRow>(
      'SELECT * FROM products WHERE id <> ? AND category = ? ORDER BY in_stock DESC, rowid LIMIT ?',
      product.id, product.category, limit,
    );
    return rows.map(mapProduct);
  });
}

export function discountPercent(product: Product) {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) return 0;
  return Math.round((1 - product.price / product.compareAtPrice) * 100);
}

export function formatPrice(price: number) {
  return `EGP ${price.toLocaleString('en-US')}`;
}
