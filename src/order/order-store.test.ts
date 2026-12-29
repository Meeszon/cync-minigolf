import type { KeyValueStorage } from '@/round';
import { memoryStorage } from '@/round/storage';
import { settle } from '@/testing/settle';

import { FAKE_MENU, createFakeOrderService } from './fake-order-service';
import { ORDER_KEY, createOrderStore } from './order-store';
import type { OrderRejection, OrderRequest, OrderService } from './types';

const MINUTE = 60_000;
const COUPON = { id: 'c1', roundId: 'round-1', colorName: 'Pink' };
const LATER = { id: 'c2', roundId: 'round-2' };
const visa = { number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' };
const entry = { number: '5555 4444 3333 1111', expires: '09/29', cvc: '987', zip: '10001' };

type PlaceResult = Awaited<ReturnType<OrderService['place']>>;

const bar = createFakeOrderService({ redeemCoupon: async () => ({ ok: true }) }).service;

function heldStorage(storage = memoryStorage()) {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const getItem = async (key: string) => {
    await released;
    return storage.getItem(key);
  };
  return { storage: { ...storage, getItem }, release };
}

function setup(storage: KeyValueStorage = memoryStorage(), time = 1_000_000) {
  const clock = { now: time };
  const requests: OrderRequest[] = [];
  const waiting: string[] = [];
  let answer: (result: PlaceResult) => void = () => undefined;
  let bring: (id: string) => void = () => undefined;
  const closeTab = jest.fn<ReturnType<OrderService['closeTab']>, []>(async () => ({ ok: true }));
  const service: OrderService = {
    menu: bar.menu,
    addCard: bar.addCard,
    place: (request) => {
      requests.push(request);
      return new Promise((resolve) => {
        answer = resolve;
      });
    },
    closeTab,
    onDelivered: (listener, open) => {
      bring = listener;
      waiting.push(...open.map((order) => order.id));
      return () => undefined;
    },
  };
  const store = createOrderStore({ service, storage, taxPercent: () => 8, now: () => clock.now });
  const state = () => store.getState();
  const accept = () => answer({ ok: true, id: `o${requests.length}`, at: clock.now });
  const order = async () => {
    state().add('cola');
    const placed = state().place();
    accept();
    return placed;
  };
  return {
    store,
    state,
    service,
    closeTab,
    clock,
    requests,
    waiting,
    accept,
    order,
    refuse: (reason: OrderRejection) => answer({ ok: false, reason }),
    bring: (id: string) => bring(id),
  };
}

async function inRound(storage = memoryStorage()) {
  const all = setup(storage);
  await all.store.ready;
  await all.state().addCard(visa);
  all.state().setRound({ hole: 3 });
  return all;
}

describe('the menu', () => {
  it('comes from the service; only what is on it goes in the cart', async () => {
    const { store, state } = setup();
    expect(state().menu).toBeNull();
    state().add('cola');
    expect(state().cart).toEqual([]);
    await store.ready;
    expect(state()).toMatchObject({ menu: FAKE_MENU, category: 'drinks' });
    state().add('oysters');
    state().add('cola');
    expect(state().cart).toEqual([{ item: 'cola', count: 1 }]);
  });

  it('says when it could not be fetched, and fetches it again on asking', async () => {
    const menu = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(FAKE_MENU);
    const store = createOrderStore({
      service: { ...bar, menu },
      storage: memoryStorage(),
      taxPercent: () => 8,
    });
    await store.ready;
    expect(store.getState()).toMatchObject({ menu: null, menuFailed: true });
    await store.getState().loadMenu();
    expect(store.getState()).toMatchObject({ menu: FAKE_MENU, menuFailed: false });
  });
});

describe('placing an order', () => {
  it('opens a tab with the cart as it was sent', async () => {
    const { state, requests, accept } = await inRound();
    state().add('cola');
    const placed = state().place();
    expect(state().placing).toBe(true);
    state().add('fries');
    state().remove('cola');
    await expect(state().place()).resolves.toBe(false);
    accept();
    await expect(placed).resolves.toBe(true);
    expect(requests).toHaveLength(1);
    expect(state()).toMatchObject({ cart: [], placing: false, refused: null });
    expect(state().tab?.orders).toEqual([
      expect.objectContaining({
        id: 'o1',
        lines: [expect.objectContaining({ item: 'cola', count: 1, price: 350 })],
        money: { subtotal: 350, discount: 0, tax: 28, total: 378 },
        hole: 3,
        table: null,
        delivered: false,
      }),
    ]);
  });

  it('does nothing with an empty cart or nowhere to bring it', async () => {
    const { store, state, requests } = setup();
    await store.ready;
    state().setTable(12);
    await expect(state().place()).resolves.toBe(false);
    state().setTable(null);
    state().add('cola');
    await expect(state().place()).resolves.toBe(false);
    expect(requests).toHaveLength(0);
  });

  it('works at a table outside a round', async () => {
    const { store, state, requests, order } = setup();
    await store.ready;
    await state().addCard(visa);
    state().setTable(12);
    await expect(order()).resolves.toBe(true);
    expect(requests[0]).toMatchObject({ table: 12, hole: null });
  });

  it('moves an open tab to another card after a decline', async () => {
    const { state, requests, order, accept, refuse } = await inRound();
    const first = state().cardId;
    await state().addCard(entry);
    const added = state().cardId;
    state().pickCard(first);
    await order();
    state().add('fries');
    const declined = state().place();
    refuse('declined');
    await declined;
    expect(state()).toMatchObject({ refused: 'declined', tab: { card: { last4: '4242' } } });

    state().pickCard(added);
    expect(state()).toMatchObject({ refused: null, tab: { card: { last4: '1111' } } });
    const placed = state().place();
    accept();
    await expect(placed).resolves.toBe(true);
    expect(requests.map((request) => request.card.last4)).toEqual(['4242', '4242', '1111']);
    expect(state().tab?.card.last4).toBe('1111');
    expect(state().tab?.orders).toHaveLength(2);
  });

  it('moves an open tab to an added card, not while placing or closing', async () => {
    const { state, order, accept } = await inRound();
    await order();
    state().add('cola');
    const placed = state().place();
    await expect(state().addCard(entry)).resolves.toEqual({ ok: false, reason: null });
    accept();
    await placed;
    await expect(state().addCard(entry)).resolves.toEqual({ ok: true });
    expect(state().tab?.card.last4).toBe('1111');
    const closing = state().closeTab(0);
    state().pickCard(state().cards[0].id);
    expect(state().tab?.card.last4).toBe('1111');
    await expect(closing).resolves.toMatchObject({ tab: { card: { last4: '1111' } } });
  });

  it('keeps the cart when declined, until something changes', async () => {
    const { state, refuse } = await inRound();
    state().add('cola');
    const placed = state().place();
    refuse('declined');
    await expect(placed).resolves.toBe(false);
    expect(state()).toMatchObject({ refused: 'declined', tab: null, placing: false });
    expect(state().cart).toHaveLength(1);
    await state().addCard(entry);
    expect(state().refused).toBeNull();
  });

  it('is unreachable when the service throws', async () => {
    const { state, service } = await inRound();
    service.place = () => Promise.reject(new Error('offline'));
    state().add('cola');
    await expect(state().place()).resolves.toBe(false);
    expect(state()).toMatchObject({ refused: 'unreachable', placing: false });
  });

  it('holds the price still while the coupons are redeemed, then uses up only those', async () => {
    const { state, accept, requests } = await inRound();
    state().setCoupons([COUPON, LATER]);
    state().add('lemonade');
    const placed = state().place();
    state().setCoupons([LATER]);
    expect(state().coupons).toEqual([COUPON, LATER]);
    accept();
    await placed;
    expect(requests[0].coupons).toEqual([COUPON]);
    expect(state().coupons).toEqual([LATER]);
    expect(state().tab?.orders[0]).toMatchObject({ freeItems: ['lemonade'], money: { total: 0 } });
  });

  it('goes on without the coupons it tried, when one was used', async () => {
    const { state, refuse } = await inRound();
    state().setCoupons([COUPON, LATER]);
    state().add('cola');
    const placed = state().place();
    refuse('couponUsed');
    await placed;
    expect(state()).toMatchObject({ refused: 'couponUsed', round: { hole: 3 }, coupons: [LATER] });
  });

  it('keeps every coupon on a declined order', async () => {
    const { state, refuse } = await inRound();
    state().setCoupons([COUPON, LATER]);
    state().add('cola');
    const placed = state().place();
    refuse('declined');
    await placed;
    expect(state().coupons).toEqual([COUPON, LATER]);
  });

  it('keeps the coupons for the visit, and lets them go when the tab is paid', async () => {
    const storage = memoryStorage();
    const { state, accept } = await inRound(storage);
    state().setCoupons([COUPON, LATER]);
    state().setRound(null);
    state().setTable(12);
    state().add('fries');
    const placed = state().place();
    accept();
    await expect(placed).resolves.toBe(true);
    expect(state().coupons).toEqual([COUPON, LATER]);
    await settle();

    const next = setup(storage);
    await next.store.ready;
    expect(next.state().coupons).toEqual([COUPON, LATER]);
    await state().closeTab(0);
    expect(state().coupons).toEqual([]);
  });

  it('reads a saved order from before as no coupons', async () => {
    const storage = memoryStorage();
    await storage.setItem(ORDER_KEY, JSON.stringify({ coupon: COUPON, savedAt: 1_000_000 }));
    const { store, state } = setup(storage);
    await store.ready;
    expect(state().coupons).toEqual([]);
  });
});

describe('delivery', () => {
  it('comes from the service, a later hole or 90 min', async () => {
    const { state, order, bring, clock } = await inRound();
    const delivered = () => state().tab?.orders.map((o) => o.delivered);
    await order();
    state().setRound({ hole: 3 });
    expect(delivered()).toEqual([false]);
    bring('o1');
    expect(delivered()).toEqual([true]);
    await order();
    state().setRound({ hole: 4 });
    expect(delivered()).toEqual([true, true]);
    await order();
    clock.now += 91 * MINUTE;
    state().setRound(null);
    expect(delivered()).toEqual([true, true, true]);
  });
});

describe('closing the tab', () => {
  it('pays it with the tip, once, also while an order is being prepared', async () => {
    const { state, order, closeTab } = await inRound();
    await order();
    const closing = state().closeTab(20);
    await expect(state().closeTab(20)).resolves.toBeNull();
    await expect(closing).resolves.toMatchObject({ tipPercent: 20, tip: 70, total: 448 });
    expect(closeTab).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ tab: null, paid: 448, closing: false, cards: [], cardId: '' });
    await state().addCard(visa);
    await order();
    expect(state().paid).toBeNull();
  });

  it('is refused while an order is being placed, and keeps the tab when declined', async () => {
    const { state, order, accept, closeTab } = await inRound();
    await expect(state().closeTab(0)).resolves.toBeNull();
    await order();
    state().add('fries');
    const placed = state().place();
    await expect(state().closeTab(0)).resolves.toBeNull();
    accept();
    await placed;
    expect(closeTab).not.toHaveBeenCalled();
    closeTab.mockResolvedValueOnce({ ok: false, reason: 'declined' });
    await expect(state().closeTab(0)).resolves.toBeNull();
    expect(state()).toMatchObject({ refused: 'declined', paid: null, closing: false });
    expect(state().tab?.orders).toHaveLength(2);
  });
});

describe('cards', () => {
  it('starts with none, and an order waits for one', async () => {
    const { store, state, requests } = setup();
    await store.ready;
    expect(state()).toMatchObject({ cards: [], cardId: '' });
    state().setRound({ hole: 3 });
    state().add('cola');
    await expect(state().place()).resolves.toBe(false);
    expect(requests).toHaveLength(0);
    expect(state().cart).toHaveLength(1);
  });

  it('picks an added one, the same one only once', async () => {
    const { state } = await inRound();
    const first = state().cardId;
    await expect(state().addCard({ ...entry, zip: '' })).resolves.toMatchObject({ ok: false });
    await expect(state().addCard(entry)).resolves.toEqual({ ok: true });
    const added = state().cardId;
    state().pickCard(first);
    state().pickCard('unknown');
    expect(state().cardId).toBe(first);
    await state().addCard(entry);
    expect(state().cardId).toBe(added);
    expect(state().cards).toHaveLength(2);
  });
});

describe('after a relaunch', () => {
  it('brings back the cart, cards, tab and table, not what was paid or its cards', async () => {
    const storage = memoryStorage();
    const first = await inRound(storage);
    await first.state().addCard(entry);
    first.state().setTable(12);
    await first.order();
    first.state().add('fries');
    await settle();
    const saved = JSON.parse(storage.data.get(ORDER_KEY)!);
    expect(saved.cards[1]).toEqual({
      id: expect.any(String),
      brand: 'mastercard',
      last4: '1111',
      expires: '09/29',
    });

    const second = setup(storage);
    await second.store.ready;
    for (const key of ['cart', 'cards', 'cardId', 'tab', 'table', 'tableMark'] as const) {
      expect(second.state()[key]).toEqual(first.state()[key]);
    }
    expect(second.waiting).toEqual(['o1']);

    await second.state().closeTab(0);
    await settle();
    const third = setup(storage);
    await third.store.ready;
    expect(third.state()).toMatchObject({ tab: null, paid: null, cards: [], cardId: '' });
  });

  it('counts old orders as delivered and drops a tab, table and cards from another day', async () => {
    const storage = memoryStorage();
    const first = await inRound(storage);
    first.state().setTable(12);
    await first.order();
    await settle();
    const later = setup(storage, first.clock.now + 91 * MINUTE);
    await later.store.ready;
    expect(later.state().tab?.orders[0].delivered).toBe(true);
    expect(later.state().table).toBe(12);
    const nextDay = setup(storage, first.clock.now + 12 * 60 * MINUTE + 1);
    await nextDay.store.ready;
    expect(nextDay.state()).toMatchObject({
      tab: null,
      table: null,
      tableMark: null,
      cards: [],
      cardId: '',
    });
  });

  it('keeps what was done before the saved order came back', async () => {
    const storage = memoryStorage();
    const first = await inRound(storage);
    first.state().setTable(12);
    await first.order();
    first.state().add('fries');
    await settle();
    const held = heldStorage(storage);
    const second = setup(held.storage);
    await settle();
    second.state().add('cola');
    second.state().setTable(null);
    await second.state().addCard(entry);
    held.release();
    await second.store.ready;
    expect(second.state()).toMatchObject({ cart: [{ item: 'cola', count: 1 }], table: null });
    expect(second.state().cards).toHaveLength(2);
    expect(second.state().tab).toMatchObject({ card: { last4: '1111' }, orders: [{ id: 'o1' }] });
  });

  it('adds an order placed at once to the saved tab', async () => {
    const storage = memoryStorage();
    await (await inRound(storage)).order();
    await settle();
    const held = heldStorage(storage);
    const second = setup(held.storage);
    await settle();
    second.state().setRound({ hole: 3 });
    second.state().add('cola');
    const placed = second.state().place();
    held.release();
    await settle();
    second.accept();
    await expect(placed).resolves.toBe(true);
    expect(second.state().tab?.orders).toHaveLength(2);
  });

  it.each([
    'not json',
    'null',
    '[]',
    JSON.stringify({ cart: [{ item: 'oysters', count: 1 }], cards: [], table: -1, tab: {} }),
    JSON.stringify({ cart: [{ item: 'cola', count: 0.5 }], cards: [{ id: 1 }], table: '12' }),
  ])('starts afresh from %j', async (json) => {
    const { store, state } = setup(memoryStorage({ [ORDER_KEY]: json }));
    await store.ready;
    expect(state()).toMatchObject({ cart: [], cards: [], cardId: '', tab: null, table: null });
  });

  it('clears everything but the round', async () => {
    const { state, order } = await inRound();
    state().setTable(12);
    await order();
    state().clear();
    expect(state()).toMatchObject({
      tab: null,
      table: null,
      cart: [],
      cards: [],
      round: { hole: 3 },
    });
  });
});
