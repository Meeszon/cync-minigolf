import { createStore, type StoreApi } from 'zustand/vanilla';

import type { KeyValueStorage } from '@/round';

import { isSameCard } from './card';
import { addTo, cartMoney, removeFrom } from './cart';
import { isOnMenu } from './menu';
import { tabMoney, tipOf } from './money';
import { readOrder, writeOrder, type SavedOrder } from './saved-order';
import { deliver, deliverPast } from './tab';
import { NO_STANDING } from './table-hold';
import type {
  Menu,
  OrderRound,
  OrderService,
  OrderState,
  PaymentCard,
  RoundStanding,
} from './types';

export const ORDER_KEY = 'order';

export interface OrderStoreOptions {
  service: OrderService;
  /** AsyncStorage in the app. */
  storage: KeyValueStorage;
  taxPercent: () => number;
  /** Where the round stands as a table is set. */
  standing?: () => RoundStanding;
  now?: () => number;
}

export type OrderStore = StoreApi<OrderState> & {
  /** Resolves once what was saved is back. */
  ready: Promise<void>;
};

const unreachable = () => ({ ok: false, reason: 'unreachable' }) as const;

const firstCategory = (menu: Menu | null) => menu?.[0]?.id ?? '';

const newPhone = (menu: Menu | null, cards: readonly PaymentCard[]) =>
  ({
    cart: [],
    category: firstCategory(menu),
    cards,
    cardId: cards[0]?.id ?? '',
    tab: null,
    paid: null,
    table: null,
    tableMark: null,
    placing: false,
    closing: false,
    refused: null,
  }) satisfies Partial<OrderState>;

export function createOrderStore(options: OrderStoreOptions): OrderStore {
  const { service, storage, taxPercent } = options;
  const standing = options.standing ?? (() => NO_STANDING);
  const now = options.now ?? Date.now;
  let restored = false;
  /** Changed before what was saved came back: the change wins. */
  const touched = new Set<string>();
  /** Where the round is now; the state's own stands still while an order is placed. */
  let latestRound: OrderRound | null = null;
  let cardsOnFile: readonly PaymentCard[] = [];

  const store = createStore<OrderState>()((set, get) => {
    const change = (patch: Partial<OrderState>) => {
      if (!restored) Object.keys(patch).forEach((key) => touched.add(key));
      set({ ...patch, refused: null });
    };
    const isBusy = () => get().placing || get().closing;
    /** An open tab moves along, so a declined card is no dead end. */
    const putOn = (card: PaymentCard, cards = get().cards) => {
      const { tab } = get();
      change({ cards, cardId: card.id, ...(tab && { tab: { ...tab, card } }) });
    };

    return {
      ...newPhone(null, []),
      menu: null,
      round: null,
      taxPercent,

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
        if (isBusy()) return false;
        const result = await service.addCard(entry).catch(unreachable);
        if (!result.ok || isBusy()) return false;
        const { card } = result;
        const { cards } = get();
        const saved = cards.find((other) => isSameCard(other, card));
        if (saved) putOn(saved);
        else putOn(card, [...cards, card]);
        return true;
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
        const same = last?.hole === round?.hole && last?.coupon === round?.coupon;
        if (!placing && !same) set({ round });
      },

      async place() {
        if (!restored) await ready;
        const state = get();
        const { cart, table, round } = state;
        if (state.placing || state.closing || cart.length === 0) return false;
        if (table === null && !round) return false;
        const { freeItem, subtotal, discount, tax, total } = cartMoney(state);
        const sent = {
          lines: cart,
          money: { subtotal, discount, tax, total },
          freeItem,
          table,
          hole: round?.hole ?? null,
        };
        const card =
          state.tab?.card ?? state.cards.find((c) => c.id === state.cardId) ?? state.cards[0];

        set({ placing: true, refused: null });
        const result = await service.place({ ...sent, card }).catch(unreachable);
        if (!result.ok) {
          const couponGone = result.reason === 'couponUsed' && latestRound;
          set({
            placing: false,
            refused: result.reason,
            round: couponGone ? { ...couponGone, coupon: false } : latestRound,
          });
          return false;
        }
        const order = { ...sent, id: result.id, at: result.at, delivered: false };
        set({
          placing: false,
          cart: [],
          paid: null,
          tab: { card, orders: [...(get().tab?.orders ?? []), order] },
          round: latestRound,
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
        const result = await service.closeTab(open, tip).catch(unreachable);
        if (!result.ok) {
          set({ closing: false, refused: result.reason });
          return null;
        }
        const tab = get().tab ?? open;
        set({ closing: false, tab: null, paid: total });
        return { tab, tipPercent, tip, total };
      },

      clear() {
        if (!isBusy()) change(newPhone(get().menu, cardsOnFile));
      },
    };
  });

  let saving: Promise<void> = Promise.resolve();
  const save = (state: SavedOrder) => {
    const json = writeOrder(state);
    saving = saving.then(() => storage.setItem(ORDER_KEY, json)).catch(() => undefined);
  };

  // Shown as soon as it is in; what was saved is checked against it.
  const menuIn = service
    .menu()
    .then((menu) => {
      store.setState({ menu, category: firstCategory(menu) });
      return menu;
    })
    .catch(() => null);

  const restore = async () => {
    const [json, menu, onFile] = await Promise.all([
      storage.getItem(ORDER_KEY).catch(() => null),
      menuIn,
      service.cards().catch(() => []),
    ]);
    cardsOnFile = onFile;
    const saved = { cards: onFile, cardId: onFile[0]?.id ?? '', ...readOrder(json, now(), menu) };
    const { cards } = store.getState();
    const kept = Object.entries(saved).filter(([key]) => !touched.has(key));
    const added = cards.filter((card) => !saved.cards.some((other) => other.id === card.id));
    restored = true;
    store.setState({
      ...Object.fromEntries(kept),
      ...(touched.has('cards') && { cards: [...saved.cards, ...added] }),
    });
    if (touched.has('cardId')) store.getState().pickCard(store.getState().cardId);
    if (touched.size > 0) save(store.getState());
    store.subscribe((state, last) => {
      const keys = ['cart', 'cards', 'cardId', 'tab', 'table', 'tableMark'] as const;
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
