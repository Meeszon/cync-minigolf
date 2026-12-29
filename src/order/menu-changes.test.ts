import { memoryStorage } from '@/round/storage';
import { settle } from '@/testing/settle';

import { FAKE_MENU, createFakeOrderService } from './fake-order-service';
import { ORDER_KEY, createOrderStore } from './order-store';
import type { Menu, OrderService } from './types';

const NOW = 1_000_000;
const visa = { number: '4242 4242 4242 4242', expires: '08/98', cvc: '123', zip: '10001' };
const SNACKS = FAKE_MENU.filter((category) => category.id === 'snacks');
const bar = createFakeOrderService({ redeemCoupon: async () => ({ ok: true }) }).service;

const storeWith = (menu: OrderService['menu'], storage = memoryStorage()) =>
  createOrderStore({
    service: { ...bar, menu, place: async () => ({ ok: true, id: 'o1', at: NOW }) },
    storage,
    taxPercent: () => 8,
    now: () => NOW,
  });

async function savedOrder() {
  const storage = memoryStorage();
  const store = storeWith(bar.menu, storage);
  await store.ready;
  const state = store.getState();
  await state.addCard(visa);
  state.setTable(12);
  state.add('cola');
  await state.place();
  state.add('cola');
  state.add('fries');
  await settle();
  const { tab, cart } = store.getState();
  expect(tab?.orders).toHaveLength(1);
  return { storage, tab, cart };
}

describe('a menu that changes', () => {
  it('leaves out empty categories, and is asked for again when nothing is on it', async () => {
    const nothing: Menu[number] = { id: 'hot', name: 'Hot', items: [] };
    const menu = jest.fn(async (): Promise<Menu> => [nothing, ...FAKE_MENU]);
    menu.mockResolvedValueOnce([nothing]);
    const store = storeWith(menu);
    await store.ready;
    expect(store.getState().menu).toEqual([]);
    await store.getState().loadMenu();
    expect(store.getState()).toMatchObject({ menu: FAKE_MENU, category: 'drinks' });
  });

  it('opens on the first category once the picked one is gone', async () => {
    const menu = jest.fn(async (): Promise<Menu> => SNACKS);
    menu.mockResolvedValueOnce([]);
    const store = storeWith(menu);
    await store.ready;
    store.getState().setCategory('sweets');
    await store.getState().loadMenu();
    expect(store.getState().category).toBe('snacks');
  });

  it('keeps the tab as it was bought and drops only the cart lines gone from it', async () => {
    const { storage, tab } = await savedOrder();
    const store = storeWith(async () => SNACKS, storage);
    await store.ready;
    expect(store.getState()).toMatchObject({ tab, cart: [{ item: 'fries', count: 1 }] });
  });

  it('does the same when it comes in after launch', async () => {
    const { storage, tab, cart } = await savedOrder();
    const menu = jest.fn(async () => SNACKS);
    menu.mockRejectedValueOnce(new Error('offline'));
    const store = storeWith(menu, storage);
    await store.ready;
    expect(store.getState()).toMatchObject({ menu: null, tab, cart });
    await store.getState().loadMenu();
    expect(store.getState()).toMatchObject({ tab, cart: [{ item: 'fries', count: 1 }] });
  });

  it('gives a tab saved without names and prices those on the menu', async () => {
    const { storage, tab } = await savedOrder();
    const saved = JSON.parse(storage.data.get(ORDER_KEY)!);
    saved.tab.orders[0].lines = [{ item: 'cola', count: 1 }];
    await storage.setItem(ORDER_KEY, JSON.stringify(saved));
    const store = storeWith(bar.menu, storage);
    await store.ready;
    expect(store.getState().tab).toEqual(tab);
  });
});
