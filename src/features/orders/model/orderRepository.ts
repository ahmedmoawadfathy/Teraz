import { getDatabase } from '@/core/db/database';
import { AppError, withDbErrors } from '@/core/errors/AppError';
import type { CartItem } from '@/features/cart/model/types';
import { nextStatus } from '@/features/orders/model/orderTracking';
import type { Order, OrderItem, OrderStatus } from '@/features/orders/model/types';

type OrderRow = {
  id: string;
  user_id: string;
  customer_name: string | null;
  order_date: string;
  status: OrderStatus;
  status_updated_at: string;
  total_price: number;
  delivery_address: string;
  phone: string;
  latitude: number;
  longitude: number;
};

type OrderItemRow = {
  order_id: string;
  product_id: string;
  name: string;
  quantity: number;
  unit_price: number;
  size: string | null;
};

const SELECT_ORDERS = `
  SELECT o.*, u.full_name AS customer_name
  FROM orders o LEFT JOIN users u ON u.id = o.user_id`;

async function attachItems(rows: OrderRow[]): Promise<Order[]> {
  if (rows.length === 0) return [];
  const db = await getDatabase();
  const items = await db.getAllAsync<OrderItemRow>(
    `SELECT * FROM order_items WHERE order_id IN (${rows.map(() => '?').join(', ')}) ORDER BY rowid`,
    ...rows.map((r) => r.id),
  );
  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    customerName: row.customer_name ?? undefined,
    orderDate: row.order_date,
    status: row.status,
    statusUpdatedAt: row.status_updated_at,
    totalPrice: row.total_price,
    deliveryAddress: row.delivery_address,
    phone: row.phone,
    latitude: row.latitude,
    longitude: row.longitude,
    items: items
      .filter((item) => item.order_id === row.id)
      .map<OrderItem>((item) => ({
        productId: item.product_id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        size: item.size ?? undefined,
      })),
  }));
}

export async function getOrdersForUser(userId: string): Promise<Order[]> {
  return withDbErrors('getOrdersForUser', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<OrderRow>(`${SELECT_ORDERS} WHERE o.user_id = ? ORDER BY o.order_date DESC`, userId);
    return attachItems(rows);
  });
}

/** Admin only: every customer's orders, newest first. */
export async function getAllOrders(): Promise<Order[]> {
  return withDbErrors('getAllOrders', async () => {
    const db = await getDatabase();
    const rows = await db.getAllAsync<OrderRow>(`${SELECT_ORDERS} ORDER BY o.order_date DESC`);
    return attachItems(rows);
  });
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  return withDbErrors('getOrderById', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<OrderRow>(`${SELECT_ORDERS} WHERE o.id = ?`, orderId);
    return row ? (await attachItems([row]))[0] : null;
  });
}

export type NewOrder = {
  userId: string;
  items: CartItem[];
  deliveryAddress: string;
  phone: string;
  latitude: number;
  longitude: number;
};

/** Saves the order and its lines and empties the cart, all in one transaction. */
export async function placeOrder(input: NewOrder): Promise<Order> {
  if (input.items.length === 0) throw new AppError('VALIDATION', 'Your cart is empty.');
  return withDbErrors('placeOrder', async () => {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const order: Order = {
      id: `TRZ-${Date.now().toString().slice(-6)}`,
      userId: input.userId,
      orderDate: now,
      status: 'Processing',
      statusUpdatedAt: now,
      totalPrice: input.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
      deliveryAddress: input.deliveryAddress,
      phone: input.phone,
      latitude: input.latitude,
      longitude: input.longitude,
      items: input.items.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.price,
        size: item.size,
      })),
    };

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO orders (id, user_id, order_date, status, status_updated_at, total_price, delivery_address, phone, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        order.id, order.userId, order.orderDate, order.status, order.statusUpdatedAt, order.totalPrice,
        order.deliveryAddress, order.phone, order.latitude, order.longitude,
      );
      for (const line of order.items) {
        await db.runAsync(
          'INSERT INTO order_items (order_id, product_id, name, quantity, unit_price, size) VALUES (?, ?, ?, ?, ?, ?)',
          order.id, line.productId, line.name, line.quantity, line.unitPrice, line.size ?? null,
        );
      }
      await db.runAsync('DELETE FROM cart_items WHERE user_id = ?', order.userId);
    });
    return order;
  });
}

/** Admin: moves an order to the next step (Processing → Shipped → Out for delivery → Delivered). */
export async function advanceOrderStatus(orderId: string): Promise<OrderStatus> {
  return withDbErrors('advanceOrderStatus', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ status: OrderStatus }>('SELECT status FROM orders WHERE id = ?', orderId);
    if (!row) throw new AppError('NOT_FOUND', `Order ${orderId} no longer exists.`);
    const next = nextStatus(row.status);
    if (!next) throw new AppError('VALIDATION', 'This order has already been delivered.');
    await db.runAsync(
      'UPDATE orders SET status = ?, status_updated_at = ? WHERE id = ?',
      next, new Date().toISOString(), orderId,
    );
    return next;
  });
}

export function formatOrderDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
