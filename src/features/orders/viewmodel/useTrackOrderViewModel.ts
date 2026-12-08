import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { reportError } from '@/core/errors/AppError';
import { useSession } from '@/features/auth/viewmodel/useSession';
import { getOrderById } from '@/features/orders/model/orderRepository';
import {
  estimatedArrival,
  liveProgress,
  pointAlong,
  distanceKm,
  googleMapsDirectionsUrl,
  nextStatus,
  ORDER_FLOW,
  regionFor,
  STORE_LOCATION,
  statusStep,
} from '@/features/orders/model/orderTracking';
import type { Order } from '@/features/orders/model/types';
import { useOrders } from '@/features/orders/viewmodel/useOrders';

const REFRESH_EVERY_MS = 10_000; // re-read the status from the database
const TICK_MS = 2_000; // move the courier on the map

export function useTrackOrderViewModel(orderId: string) {
  const { user } = useSession();
  const { advanceStatus } = useOrders();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Clock that moves the courier while the order is on the road.
  const moving = order?.status === 'Shipped' || order?.status === 'Out for delivery';
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, [moving]);

  const load = useCallback(async () => {
    try {
      const found = await getOrderById(orderId);
      if (!found) setError(`We could not find order ${orderId}.`);
      else {
        setOrder(found);
        setError(null);
      }
    } catch (e) {
      setError(reportError('trackOrder', e, 'Tracking is unavailable right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  // Reload when the screen is opened again, and poll while it stays open (status may change).
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, REFRESH_EVERY_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  const destination = order ? { latitude: order.latitude, longitude: order.longitude } : null;

  const tracking = useMemo(() => {
    if (!order || !destination) return null;
    const progress = liveProgress(order.status, order.statusUpdatedAt, now);
    return {
      courier: pointAlong(STORE_LOCATION, destination, progress),
      // Web map is an embedded Google Map: only reload it when the courier moved ~5% of the way.
      courierSnapped: pointAlong(STORE_LOCATION, destination, Math.floor(progress * 20) / 20),
      moving,
      region: regionFor(STORE_LOCATION, destination),
      step: statusStep(order.status),
      steps: ORDER_FLOW,
      distance: distanceKm(STORE_LOCATION, destination),
      next: nextStatus(order.status),
      progress,
      eta: estimatedArrival(order.status, progress, distanceKm(STORE_LOCATION, destination), order.statusUpdatedAt, now),
    };
  }, [order?.status, order?.latitude, order?.longitude, order?.statusUpdatedAt, now]);

  /** Inter-app communication: hands the route to the Google Maps app. */
  async function openInGoogleMaps() {
    if (!destination) return;
    try {
      await Linking.openURL(googleMapsDirectionsUrl(STORE_LOCATION, destination));
    } catch (e) {
      setActionError(reportError('openGoogleMaps', e, 'Google Maps could not be opened on this device.'));
    }
  }

  /** Admin only. */
  async function advance() {
    if (!order || updating) return;
    setUpdating(true);
    setActionError(null);
    try {
      await advanceStatus(order.id);
      await load();
    } catch (e) {
      setActionError(reportError('advanceStatus', e));
    } finally {
      setUpdating(false);
    }
  }

  return {
    order,
    loading,
    error,
    actionError,
    tracking,
    store: STORE_LOCATION,
    destination,
    isAdmin: user?.role === 'admin',
    updating,
    advance,
    openInGoogleMaps,
    reload: load,
  };
}
