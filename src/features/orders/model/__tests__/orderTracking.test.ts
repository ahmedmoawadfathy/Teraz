/**
 * Extra unit test — Live order tracking (FR9 Order Tracking).
 */
import {
  DELIVERY_LEG_MIN,
  estimatedArrival,
  liveProgress,
  nextStatus,
  pointAlong,
  SHIPPED_LEG_MIN,
} from '@/features/orders/model/orderTracking';

const start = '2026-12-07T10:00:00.000Z';
const after = (minutes: number) => new Date(new Date(start).getTime() + minutes * 60_000);

describe('liveProgress', () => {
  it('keeps the courier at the store while processing and at the door when delivered', () => {
    expect(liveProgress('Processing', start, after(30))).toBe(0);
    expect(liveProgress('Delivered', start, after(0))).toBe(1);
  });

  it('moves the courier forward as time passes', () => {
    const early = liveProgress('Out for delivery', start, after(1));
    const later = liveProgress('Out for delivery', start, after(5));
    expect(early > 0.4).toBe(true);
    expect(later > early).toBe(true);
  });

  it('stops at the hub when shipped and waits at the door when out for delivery', () => {
    expect(liveProgress('Shipped', start, after(SHIPPED_LEG_MIN * 10))).toBe(0.4);
    expect(liveProgress('Out for delivery', start, after(DELIVERY_LEG_MIN * 10))).toBe(0.97);
  });
});

describe('route helpers', () => {
  it('finds the point a fraction of the way along the route', () => {
    const p = pointAlong({ latitude: 30, longitude: 31 }, { latitude: 31, longitude: 32 }, 0.5);
    expect(p).toEqual({ latitude: 30.5, longitude: 31.5 });
  });

  it('follows the order flow and stops after delivery', () => {
    expect(nextStatus('Processing')).toBe('Shipped');
    expect(nextStatus('Out for delivery')).toBe('Delivered');
    expect(nextStatus('Delivered')).toBeNull();
  });

  it('gives a shorter ETA as the courier gets closer', () => {
    const now = after(1);
    const far = estimatedArrival('Out for delivery', 0.5, 4, start, now).title;
    const near = estimatedArrival('Out for delivery', 0.9, 4, start, now).title;
    const minutes = (t: string) => Number(t.replace(/\D+/g, ''));
    expect(minutes(near) < minutes(far)).toBe(true);
  });
});
