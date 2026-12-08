import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { reportError } from '@/core/errors/AppError';
import { useSession } from '@/features/auth/viewmodel/useSession';
import * as repo from '@/features/orders/model/orderRepository';
import type { Order } from '@/features/orders/model/types';

type OrdersValue = {
  orders: Order[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getOrder: (orderId: string) => Order | undefined;
  placeOrder: (input: Omit<repo.NewOrder, 'userId'>) => Promise<Order>;
  advanceStatus: (orderId: string) => Promise<void>;
};

const OrdersContext = createContext<OrdersValue | null>(null);

/** Shared orders ViewModel. Customers see their own orders; the admin sees every order. */
export function OrdersProvider({ children }: PropsWithChildren) {
  const { user } = useSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setOrders(user.role === 'admin' ? await repo.getAllOrders() : await repo.getOrdersForUser(user.id));
    } catch (e) {
      setError(reportError('loadOrders', e, 'Your orders could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function placeOrder(input: Omit<repo.NewOrder, 'userId'>) {
    if (!user) throw new Error('Not logged in');
    const order = await repo.placeOrder({ ...input, userId: user.id });
    setOrders((current) => [{ ...order, customerName: user.fullName }, ...current]);
    return order;
  }

  async function advanceStatus(orderId: string) {
    const status = await repo.advanceOrderStatus(orderId);
    const now = new Date().toISOString();
    setOrders((current) => current.map((o) => (o.id === orderId ? { ...o, status, statusUpdatedAt: now } : o)));
  }

  return (
    <OrdersContext.Provider
      value={{
        orders,
        loading,
        error,
        refresh,
        getOrder: (orderId) => orders.find((order) => order.id === orderId),
        placeOrder,
        advanceStatus,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const value = useContext(OrdersContext);
  if (!value) throw new Error('useOrders must be inside OrdersProvider');
  return value;
}
