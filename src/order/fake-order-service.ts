// The venue's bar until the backend exists.

import { createStore } from 'zustand/vanilla';

import { systemScheduler, type Scheduler } from '@/round/scheduler';

import { tabMoney } from './money';
import type { Cents, OrderService, RedeemCoupon } from './types';

export const PLACE_MS = 1100;
export const PLACE_FREE_MS = 600;
export const DELIVER_MS = 9000;

interface FakeOrderOptions {
  redeemCoupon: RedeemCoupon;
  scheduler?: Scheduler;
  /** Epoch ms. */
  now?: () => number;
}

export function createFakeOrderService({
  redeemCoupon,
  scheduler = systemScheduler,
  now = Date.now,
}: FakeOrderOptions) {
  const card = createStore(() => ({ declineNext: false }));
  const listeners = new Set<(orderId: string) => void>();
  /** Being prepared: how to cancel each one's delivery. */
  const preparing = new Map<string, () => void>();
  let placed = 0;

  const bring = (id: string) => {
    preparing.get(id)?.();
    preparing.delete(id);
    for (const listener of [...listeners]) listener(id);
  };
  const prepare = (id: string, ms: number) => {
    if (!preparing.has(id))
      preparing.set(
        id,
        scheduler.schedule(() => bring(id), ms),
      );
  };

  /** Takes as long as a payment; false when the card is declined. */
  const charge = async (total: Cents): Promise<boolean> => {
    await new Promise<void>((resolve) => {
      scheduler.schedule(resolve, total === 0 ? PLACE_FREE_MS : PLACE_MS);
    });
    const declined = card.getState().declineNext;
    if (declined) card.setState({ declineNext: false });
    return !declined;
  };

  const service: OrderService = {
    async place({ money, freeItem }) {
      if (!(await charge(money.total))) return { ok: false, reason: 'declined' };
      if (freeItem) {
        const redeemed = await redeemCoupon();
        if (!redeemed.ok) {
          const used = redeemed.reason === 'noCoupon' || redeemed.reason === 'alreadyRedeemed';
          return { ok: false, reason: used ? 'couponUsed' : 'unreachable' };
        }
      }
      const at = now();
      const id = `order-${at.toString(36)}-${++placed}`;
      prepare(id, DELIVER_MS);
      return { ok: true, id, at };
    },
    async closeTab(tab, tip) {
      const paid = await charge(tabMoney(tab).total + tip);
      return paid ? { ok: true } : { ok: false, reason: 'declined' };
    },
    onDelivered(listener, waiting) {
      listeners.add(listener);
      for (const { id, at } of waiting) {
        prepare(id, Math.min(DELIVER_MS, Math.max(0, at + DELIVER_MS - now())));
      }
      return () => listeners.delete(listener);
    },
  };

  return {
    service,
    controls: {
      card,
      declineNext: (declineNext: boolean) => card.setState({ declineNext }),
      deliverNow: () => [...preparing.keys()].forEach(bring),
    },
  };
}

/** For the dev tools. */
export type FakeOrderControls = ReturnType<typeof createFakeOrderService>['controls'];
