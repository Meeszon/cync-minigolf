import { createStore, type StoreApi } from 'zustand/vanilla';

import type { KeyValueStorage } from '@/round';

import { isSameCard } from './card';
import { addTo, cartMoney, removeFrom } from './cart';
import { isOnMenu, linesOnMenu, placedLine, withoutEmpty } from './menu';
import { tabMoney, tipOf } from './money';
import { readOrder, writeOrder, type SavedOrder } from './saved-order';
import { deliver, deliverPast } from './tab';
import { NO_STANDING } from './table-hold';
import type {
  Menu,
  OrderCoupon,
  OrderRound,
  OrderService,
  OrderState,
  PaymentCard,
  RoundStanding,
} from './types';

export const ORDER_KEY = 'order';

export interface OrderStoreOptions {
  service: OrderService;
  storage: KeyValueStorage;
  taxPercent: () => number;
  standing?: () => RoundStanding;
  now?: () => number;
}

export type OrderStore = StoreApi<OrderState> & {
  ready: Promise<void>;
};

const unreachable = () => ({ ok: false, reason: 'unreachable' }) as const;

const firstCategory = (menu: Menu | null) => menu?.[0]?.id ?? '';

const sameCoupons = (a: readonly OrderCoupon[], b: readonly OrderCoupon[]) =>
  a.length === b.length &&
  a.every((coupon, i) => coupon.id === b[i].id && coupon.colorName === b[i].colorName);

const newPhone = (menu: Menu | null) =>
  ({
    cart: [],
    category: firstCategory(menu),
    cards: [],
    cardId: '',
    tab: null,
    paid: null,
    table: null,
    tableMark: null,
    coupons: [],
    helpSeen: false,
    placing: false,
    closing: false,
    refused: null,
  }) satisfies Partial<OrderState>;

export function createOrderStore(options: OrderStoreOptions): OrderStore {
  const { service, storage, taxPercent } = options;
  const standing = options.standing ?? (() => NO_STANDING);
  const now = options.now ?? Date.now;
  let restored = false;
  let cleared = 0;
  const touched = new Set<string>();
  let latestRound: OrderRound | null = null;
  let latestCoupons: readonly OrderCoupon[] = [];

  const store = createStore<OrderState>()((set, get) => {
    const change = (patch: Partial<OrderState>) => {
      if (!restored) Object.keys(patch).forEach((key) => touched.add(key));
      set({ ...patch, refused: null });
    };
    const isBusy = () => get().placing || get().closing;
    const putOn = (card: PaymentCard, cards = get().cards) => {
      const { tab } = get();
      change({ cards, cardId: card.id, ...(tab && { tab: { ...tab, card } }) });
    };

    return {
      ...newPhone(null),
      menu: null,
      menuFailed: false,
      round: null,
      taxPercent,

      async loadMenu() {
        if (get().menu?.length) return;
        set({ menuFailed: false });
        await fetchMenu();
      },

      setCategory: (category) => set({ category }),
      add(item) {
        const { menu, placing, cart } = get();
        if (menu && isOnMenu(menu, item) && !placing) change({ cart: addTo(cart, item) });
      },
      remove(item) {
        if (!get().placing) change({ cart: removeFrom(get().cart, item) });
      },
      pickCard(id) {
        const card = get().cards.find((other) => other.id === id);
        if (card && !isBusy()) putOn(card);
      },
      async addCard(entry) {
        if (isBusy()) return { ok: false, reason: null };
        const before = cleared;
        const result = await service.addCard(entry).catch(unreachable);
        if (isBusy() || before !== cleared) return { ok: false, reason: null };
        if (!result.ok) return result;
        const { card } = result;
        const { cards } = get();
        const saved = cards.find((other) => isSameCard(other, card));
        if (saved) putOn(saved);
        else putOn(card, [...cards, card]);
        return { ok: true };
      },
      setTable(table) {
        change({ table, tableMark: table === null ? null : { at: now(), ...standing() } });
      },
      setTableMark: (tableMark) => set({ tableMark }),

      setRound(round) {
        latestRound = round;
        const { round: last, tab, placing } = get();
        const brought = tab && deliverPast(tab, now(), round?.hole ?? null);
        if (brought !== tab) set({ tab: brought });
        if (!placing && last?.hole !== round?.hole) set({ round });
      },

      setCoupons(coupons) {
        latestCoupons = coupons;
        const { coupons: last, placing } = get();
        if (placing || sameCoupons(last, coupons)) return;
        if (!restored) touched.add('coupons');
        set({ coupons });
      },

      seeHelp() {
        if (!restored) touched.add('helpSeen');
        set({ helpSeen: true });
      },

      async place() {
        if (!restored) await ready;
        const state = get();
        const { menu, cart, table, round, coupons } = state;
        if (!menu || state.placing || state.closing || cart.length === 0) return false;
        if (table === null && !round) return false;
        const { freeItems, subtotal, discount, tax, total } = cartMoney(state);
        const sent = {
          lines: cart,
          money: { subtotal, discount, tax, total },
          freeItems,
          table,
          hole: round?.hole ?? null,
        };
        const card =
          state.tab?.card ?? state.cards.find((c) => c.id === state.cardId) ?? state.cards[0];
        if (!card) return false;

        set({ placing: true, refused: null });
        const before = cleared;
        const used = coupons.slice(0, freeItems.length);
        const result = await service.place({ ...sent, card, coupons: used }).catch(unreachable);
        if (before !== cleared) return false;
        if (result.ok || result.reason === 'couponUsed') {
          latestCoupons = latestCoupons.filter((coupon) => !used.some((u) => u.id === coupon.id));
        }
        if (!result.ok) {
          set({
            placing: false,
            refused: result.reason,
            round: latestRound,
            coupons: latestCoupons,
          });
          return false;
        }
        const lines = cart.map((line) => placedLine(menu, line));
        const order = { ...sent, lines, id: result.id, at: result.at, delivered: false };
        set({
          placing: false,
          cart: [],
          paid: null,
          tab: { card, orders: [...(get().tab?.orders ?? []), order] },
          round: latestRound,
          coupons: latestCoupons,
        });
        return true;
      },

      async closeTab(tipPercent) {
        if (!restored) await ready;
        const { tab: open, placing, closing } = get();
        if (!open || placing || closing) return null;
        const tip = tipOf(open, tipPercent);
        const total = tabMoney(open).total + tip;

        set({ closing: true, refused: null });
        const before = cleared;
        const result = await service.closeTab(open, tip).catch(unreachable);
        if (before !== cleared) return null;
        if (!result.ok) {
          set({ closing: false, refused: result.reason });
          return null;
        }
        const tab = get().tab ?? open;
        const { roundId } = standing();
        const inPlay = get().coupons.filter((coupon) => coupon.roundId === roundId);
        latestCoupons = inPlay;
        set({ closing: false, tab: null, paid: total, cards: [], cardId: '', coupons: inPlay });
        return { tab, tipPercent, tip, total };
      },

      clear() {
        cleared += 1;
        latestCoupons = [];
        change({ ...newPhone(get().menu), round: latestRound });
      },
    };
  });

  let saving: Promise<void> = Promise.resolve();
  const save = (state: SavedOrder) => {
    const json = writeOrder(state, now());
    saving = saving.then(() => storage.setItem(ORDER_KEY, json)).catch(() => undefined);
  };

  function fetchMenu(): Promise<void> {
    return service
      .menu()
      .then((all) => {
        const menu = withoutEmpty(all);
        const { cart, category } = store.getState();
        store.setState({
          menu,
          menuFailed: false,
          cart: linesOnMenu(menu, cart),
          category: menu.some(({ id }) => id === category) ? category : firstCategory(menu),
        });
      })
      .catch(() => store.setState({ menuFailed: true }));
  }

  const menuIn = fetchMenu();

  const restore = async () => {
    const [json] = await Promise.all([storage.getItem(ORDER_KEY).catch(() => null), menuIn]);
    const saved = readOrder(json, now(), store.getState().menu);
    const savedCards = saved.cards ?? [];
    const kept = Object.entries(saved).filter(([key]) => !touched.has(key));
    const added = store
      .getState()
      .cards.filter((card) => !savedCards.some((other) => other.id === card.id));
    restored = true;
    store.setState({
      ...Object.fromEntries(kept),
      ...(touched.has('cards') && { cards: [...savedCards, ...added] }),
    });
    if (touched.has('cardId')) store.getState().pickCard(store.getState().cardId);
    if (touched.size > 0) save(store.getState());
    store.subscribe((state, last) => {
      const keys = [
        'cart',
        'cards',
        'cardId',
        'tab',
        'table',
        'tableMark',
        'coupons',
        'helpSeen',
      ] as const;
      if (keys.some((key) => state[key] !== last[key])) save(state);
    });
    service.onDelivered(
      (id) => {
        const { tab } = store.getState();
        if (tab) store.setState({ tab: deliver(tab, (order) => order.id === id) });
      },
      store.getState().tab?.orders.filter((order) => !order.delivered) ?? [],
    );
  };

  const ready = restore();
  return Object.assign(store, { ready });
}
