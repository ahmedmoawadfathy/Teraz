import { useMemo, useState } from 'react';
import { confirmAction, showMessage } from '@/core/ui/dialogs';
import { reportError } from '@/core/errors/AppError';
import { useSession } from '@/features/auth/viewmodel/useSession';
import { nextStatus, ORDER_FLOW } from '@/features/orders/model/orderTracking';
import type { OrderStatus } from '@/features/orders/model/types';
import { useOrders } from '@/features/orders/viewmodel/useOrders';

export type AdminFilter = OrderStatus | 'All';

/** ViewModel for the Admin actor: sees every order and moves it through the delivery steps. */
export function useAdminOrdersViewModel() {
  const { user, signOut } = useSession();
  const { orders, loading, error, refresh, advanceStatus } = useOrders();
  const [filter, setFilter] = useState<AdminFilter>('All');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result = { All: orders.length } as Record<AdminFilter, number>;
    ORDER_FLOW.forEach((status) => (result[status] = orders.filter((o) => o.status === status).length));
    return result;
  }, [orders]);

  const visible = useMemo(() => (filter === 'All' ? orders : orders.filter((o) => o.status === filter)), [orders, filter]);

  const revenue = useMemo(() => orders.reduce((sum, o) => sum + o.totalPrice, 0), [orders]);

  async function advance(orderId: string, status: OrderStatus) {
    const next = nextStatus(status);
    if (!next || updatingId) return;
    setUpdatingId(orderId);
    try {
      await advanceStatus(orderId);
    } catch (e) {
      showMessage('Status not updated', reportError('adminAdvance', e));
    } finally {
      setUpdatingId(null);
    }
  }

  function confirmSignOut() {
    confirmAction('Log out', 'Do you want to log out of the admin panel?', 'Log out', () => signOut());
  }

  return {
    adminName: user?.fullName ?? 'Admin',
    orders: visible,
    counts,
    revenue,
    filter,
    setFilter,
    filters: ['All', ...ORDER_FLOW] as AdminFilter[],
    loading,
    error,
    refresh,
    updatingId,
    advance,
    confirmSignOut,
  };
}
