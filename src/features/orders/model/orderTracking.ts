import type { OrderStatus } from '@/features/orders/model/types';

/** Order tracking rules (pure, no React): status flow and courier position on the map. */
export type LatLng = { latitude: number; longitude: number };

/** Teraz store (orders are dispatched from here). */
export const STORE_LOCATION: LatLng & { name: string } = {
  name: 'Teraz Store, Zamalek',
  latitude: 30.0609,
  longitude: 31.2194,
};

export const ORDER_FLOW: OrderStatus[] = ['Processing', 'Shipped', 'Out for delivery', 'Delivered'];

export function nextStatus(status: OrderStatus): OrderStatus | null {
  const index = ORDER_FLOW.indexOf(status);
  return index >= 0 && index < ORDER_FLOW.length - 1 ? ORDER_FLOW[index + 1] : null;
}

export function statusStep(status: OrderStatus) {
  return ORDER_FLOW.indexOf(status);
}

/**
 * Live courier simulation. There is no real courier GPS feed, so the courier moves along the
 * route according to the time passed since the admin set the status:
 *   Processing        -> waits at the store (0)
 *   Shipped           -> drives from the store to the hub, 0 -> 0.4 in SHIPPED_LEG_MIN minutes
 *   Out for delivery  -> drives to the customer, 0.4 -> 0.97 in DELIVERY_LEG_MIN minutes
 *   Delivered         -> at the customer's door (1)
 */
export const SHIPPED_LEG_MIN = 3;
export const DELIVERY_LEG_MIN = 8;
const HUB = 0.4;
const DOOR = 0.97;

function minutesSince(iso: string, now: Date) {
  return Math.max(0, (now.getTime() - new Date(iso).getTime()) / 60_000);
}

/** 0 = store, 1 = customer. */
export function liveProgress(status: OrderStatus, statusUpdatedAt: string, now = new Date()): number {
  const elapsed = minutesSince(statusUpdatedAt, now);
  switch (status) {
    case 'Processing':
      return 0;
    case 'Shipped':
      return Math.min(HUB, (elapsed / SHIPPED_LEG_MIN) * HUB);
    case 'Out for delivery':
      return Math.min(DOOR, HUB + (elapsed / DELIVERY_LEG_MIN) * (DOOR - HUB));
    case 'Delivered':
      return 1;
  }
}

/** Point a fraction t (0..1) of the way from `from` to `to`. */
export function pointAlong(from: LatLng, to: LatLng, t: number): LatLng {
  const k = Math.min(1, Math.max(0, t));
  return {
    latitude: from.latitude + (to.latitude - from.latitude) * k,
    longitude: from.longitude + (to.longitude - from.longitude) * k,
  };
}

/** Map region that fits both points with some padding. */
export function regionFor(a: LatLng, b: LatLng) {
  const latitudeDelta = Math.max(Math.abs(a.latitude - b.latitude) * 1.8, 0.02);
  const longitudeDelta = Math.max(Math.abs(a.longitude - b.longitude) * 1.8, 0.02);
  return {
    latitude: (a.latitude + b.latitude) / 2,
    longitude: (a.longitude + b.longitude) / 2,
    latitudeDelta,
    longitudeDelta,
  };
}

/** Straight-line distance in km (haversine), shown as "x km away". */
export function distanceKm(a: LatLng, b: LatLng) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Google Maps URL (opens the Google Maps app, or the website if the app is not installed). */
export function googleMapsDirectionsUrl(from: LatLng, to: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.latitude},${from.longitude}&destination=${to.latitude},${to.longitude}&travelmode=driving`;
}

const COURIER_SPEED_KMH = 22; // average city speed in Cairo traffic

/** Human-readable delivery estimate, based on where the courier is now. */
export function estimatedArrival(status: OrderStatus, progress: number, distance: number, statusUpdatedAt: string, now = new Date()) {
  switch (status) {
    case 'Processing':
      return { title: 'Preparing your order', detail: 'Usually ships within 24 hours.' };
    case 'Shipped':
      return { title: 'On the way to the courier hub', detail: 'Out for delivery soon. Usually within 1–2 days.' };
    case 'Out for delivery': {
      const remainingKm = distance * (1 - progress);
      const byTime = DELIVERY_LEG_MIN * ((DOOR - progress) / (DOOR - HUB));
      const minutes = Math.max(1, Math.round(Math.max(byTime, (remainingKm / COURIER_SPEED_KMH) * 60 * 0.4)));
      if (progress >= DOOR) return { title: 'Courier is at your door', detail: 'Please be ready to receive your order.' };
      const eta = new Date(now.getTime() + minutes * 60_000);
      const time = eta.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      return { title: `Arriving in about ${minutes} min`, detail: `Expected around ${time} · ${remainingKm.toFixed(1)} km to go.` };
    }
    case 'Delivered':
      return {
        title: 'Delivered',
        detail: `Delivered on ${new Date(statusUpdatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.`,
      };
  }
}
