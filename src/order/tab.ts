import type { PlacedOrder, Tab } from './types';

const MINUTE = 60_000;
const DELIVERED_AFTER = 90 * MINUTE;
/** Staff close a tab left open at the end of the day. */
export const DAY_OVER = 12 * 60 * MINUTE;

/** The same tab when nothing was brought out. */
export function deliver(tab: Tab, isBrought: (order: PlacedOrder) => boolean): Tab {
  if (!tab.orders.some((order) => !order.delivered && isBrought(order))) return tab;
  return {
    ...tab,
    orders: tab.orders.map((order) =>
      !order.delivered && isBrought(order) ? { ...order, delivered: true } : order,
    ),
  };
}

/** Nobody waits longer than 90 min, or into the next hole. */
export const deliverPast = (tab: Tab, now: number, hole: number | null): Tab =>
  deliver(
    tab,
    (order) =>
      now - order.at > DELIVERED_AFTER ||
      (hole !== null && order.hole !== null && hole > order.hole),
  );

export const isLeftOpen = (tab: Tab, now: number): boolean =>
  now - Math.max(...tab.orders.map((order) => order.at)) > DAY_OVER;
