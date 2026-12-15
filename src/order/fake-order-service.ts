// The venue's bar until the backend exists.

import { createStore } from 'zustand/vanilla';

import { isOffline, unanswered, type FakeNetwork } from '@/backend/fake-network';
import { systemScheduler, type Scheduler } from '@/round/scheduler';

import { cardFrom } from './card';
import { tabMoney } from './money';
import type { Cents, Menu, MenuItem, OrderService, RedeemCoupon } from './types';

type Row = [id: string, name: string, description: string, price: Cents, picture: string];

const category = (id: string, name: string, freeWithCoupon: boolean, rows: Row[]) => ({
  id,
  name,
  items: rows.map(([item, itemName, description, price, picture]): MenuItem => ({
    id: item,
    name: itemName,
    description,
    price,
    picture,
    freeWithCoupon,
  })),
});

// OPEN: Menu per venue
// OPEN: Menu photos
export const FAKE_MENU: Menu = [
  category('drinks', 'Drinks', true, [
    ['cola', 'Coca-Cola', 'Bottle, 12 oz', 350, 'cola'],
    ['lemonade', 'Lemonade', 'Pink, bottle', 400, 'lemonade'],
    ['icedTea', 'Iced tea', 'Green tea', 375, 'icedTea'],
    ['water', 'Water', 'Still, bottle', 250, 'water'],
    ['cappuccino', 'Cappuccino', 'Oat or dairy milk', 450, 'cola'],
    ['draftBeer', 'Draft beer', 'Lager, 16 oz', 700, 'lemonade'],
    ['beer', 'Beer', 'Bottle, 12 oz', 650, 'beer'],
    ['whiteWine', 'White wine', 'Dry, glass', 900, 'icedTea'],
    ['redWine', 'Red wine', 'House, glass', 900, 'water'],
  ]),
  category('snacks', 'Snacks', false, [
    ['fries', 'Fries', 'With ketchup', 550, 'beer'],
    ['popcorn', 'Popcorn', 'Sweet or salty', 400, 'cola'],
    ['grilledCheese', 'Grilled cheese', 'Ham optional', 650, 'lemonade'],
    ['hotDog', 'Hot dog', 'Fried onions', 600, 'icedTea'],
    ['miniPizza', 'Mini pizza', 'Margherita', 950, 'water'],
  ]),
  category('sweets', 'Sweets', false, [
    ['iceCreamBar', 'Ice cream bar', 'Chocolate dipped', 400, 'beer'],
    ['cookie', 'Choc chip cookie', 'Baked today', 300, 'cola'],
    ['softServe', 'Soft serve', 'Vanilla, cone', 375, 'lemonade'],
  ]),
];

const PLACE_MS = 1100;
const PLACE_FREE_MS = 600;
const DELIVER_MS = 9000;

interface FakeOrderOptions {
  redeemCoupon: RedeemCoupon;
  /** Always online without one. */
  network?: FakeNetwork;
  scheduler?: Scheduler;
  /** Epoch ms. */
  now?: () => number;
}

export function createFakeOrderService({
  redeemCoupon,
  network,
  scheduler = systemScheduler,
  now = Date.now,
}: FakeOrderOptions) {
  const card = createStore(() => ({ declineNext: false }));
  const listeners = new Set<(orderId: string) => void>();
  /** Being prepared: how to cancel each one's delivery. */
  const preparing = new Map<string, () => void>();
  let placed = 0;
  let added = 0;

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

  /** Takes as long as a payment. Offline before or during it, nothing is charged. */
  const charge = async (total: Cents): Promise<'paid' | 'declined' | 'unreachable'> => {
    if (isOffline(network)) return unanswered(scheduler).catch(() => 'unreachable' as const);
    await new Promise<void>((resolve) => {
      scheduler.schedule(resolve, total === 0 ? PLACE_FREE_MS : PLACE_MS);
    });
    if (isOffline(network)) return 'unreachable';
    const declined = card.getState().declineNext;
    if (declined) card.setState({ declineNext: false });
    return declined ? 'declined' : 'paid';
  };

  const service: OrderService = {
    menu: async () => (isOffline(network) ? unanswered(scheduler) : FAKE_MENU),
    async addCard(entry) {
      if (isOffline(network)) return { ok: false, reason: 'unreachable' };
      // Only the brand, last four and expiry come back, as from a real provider.
      const card = cardFrom(entry, `card-${now().toString(36)}-${++added}`);
      return card ? { ok: true, card } : { ok: false, reason: 'declined' };
    },
    async place({ money, freeItem }) {
      const charged = await charge(money.total);
      if (charged !== 'paid') return { ok: false, reason: charged };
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
      const charged = await charge(tabMoney(tab).total + tip);
      return charged === 'paid' ? { ok: true } : { ok: false, reason: charged };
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
