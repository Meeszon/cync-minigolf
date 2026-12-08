import type { BallId } from '@/domain';
import type { SendResult } from '@/round';

export type Cents = number;

export type MenuItemId =
  | 'cola'
  | 'lemonade'
  | 'icedTea'
  | 'water'
  | 'cappuccino'
  | 'draftBeer'
  | 'beer'
  | 'whiteWine'
  | 'redWine'
  | 'fries'
  | 'popcorn'
  | 'grilledCheese'
  | 'hotDog'
  | 'miniPizza'
  | 'iceCreamBar'
  | 'cookie'
  | 'softServe';

export interface MenuItem {
  id: MenuItemId;
  name: string;
  detail: string;
  price: Cents;
}

export type MenuCategoryId = 'drinks' | 'snacks' | 'sweets';

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  items: readonly MenuItem[];
}

/** In the order they were added; a count is at least 1. */
export interface OrderLine {
  item: MenuItemId;
  count: number;
}

export interface OrderMoney {
  subtotal: Cents;
  /** What the coupon takes off. */
  discount: Cents;
  tax: Cents;
  total: Cents;
}

export type CardBrand = 'visa' | 'mastercard';

/** All that is kept of a card. */
export interface PaymentCard {
  id: string;
  brand: CardBrand;
  last4: string;
  /** MM/YY. */
  expires: string;
}

export interface CardEntry {
  number: string;
  expires: string;
  cvc: string;
  zip: string;
}

export interface PlacedOrder {
  id: string;
  /** Epoch ms. */
  at: number;
  lines: readonly OrderLine[];
  money: OrderMoney;
  /** The drink the coupon paid for. */
  freeItem: MenuItemId | null;
  /** null: brought to the hole. */
  table: number | null;
  /** null: ordered outside a round. */
  hole: number | null;
  delivered: boolean;
}

export interface Tab {
  card: PaymentCard;
  /** Oldest first, at least one. */
  orders: readonly PlacedOrder[];
}

export type OrderRejection = 'declined' | 'couponUsed' | 'unreachable';

export interface OrderRequest {
  lines: readonly OrderLine[];
  money: OrderMoney;
  freeItem: MenuItemId | null;
  table: number | null;
  hole: number | null;
  card: PaymentCard;
}

/** The venue's bar and its payments. */
export interface OrderService {
  /** Redeems the coupon with the order: a refused order leaves it unused. */
  place(
    request: OrderRequest,
  ): Promise<{ ok: true; id: string; at: number } | { ok: false; reason: OrderRejection }>;
  closeTab(
    tab: Tab,
    tip: Cents,
  ): Promise<{ ok: true } | { ok: false; reason: 'declined' | 'unreachable' }>;
  /** Calls back for each order brought out, `waiting` from before a relaunch included. */
  onDelivered(
    listener: (orderId: string) => void,
    waiting: readonly Pick<PlacedOrder, 'id' | 'at'>[],
  ): () => void;
}

export type RedeemCoupon = () => Promise<SendResult>;

/** Where the round stands, as far as ordering goes; null outside a round. */
export interface OrderRound {
  hole: number;
  /** The round's coupon is there to use. */
  coupon: boolean;
}

/** How far each ball has come; joinCode null: no round, or its events are not in yet. */
export interface RoundStanding {
  joinCode: string | null;
  holes: Readonly<Record<BallId, number>>;
}

/** Where the round stood when the table was set. */
export interface TableMark extends RoundStanding {
  /** Epoch ms. */
  at: number;
}

export interface OrderState {
  cart: readonly OrderLine[];
  category: MenuCategoryId;
  cards: readonly PaymentCard[];
  cardId: string;
  tab: Tab | null;
  /** What the last tab came to, until the next order. */
  paid: Cents | null;
  table: number | null;
  /** null without a table. */
  tableMark: TableMark | null;
  round: OrderRound | null;
  placing: boolean;
  closing: boolean;
  /** Why the last order or closing did not go through, until something changes. */
  refused: OrderRejection | null;

  setCategory(category: MenuCategoryId): void;
  add(item: MenuItemId): void;
  remove(item: MenuItemId): void;
  /** An open tab moves to it; ignored while placing or closing. */
  pickCard(id: string): void;
  /** Saves and picks it; false when the entry is not complete, or while placing or closing. */
  addCard(entry: CardEntry): boolean;
  /** null: back to where you are playing. */
  setTable(table: number | null): void;
  /** True once the order is in; the cart is then empty. */
  place(): Promise<boolean>;
  /** Pays the tab; its final lines stay readable through the returned value. */
  closeTab(tipPercent: number): Promise<ClosedTab | null>;
  setRound(round: OrderRound | null): void;
  setTableMark(mark: TableMark): void;
  taxPercent(): number;
  /** Dev tools: back to a new phone. */
  clear(): void;
}

export interface ClosedTab {
  tab: Tab;
  tipPercent: number;
  tip: Cents;
  total: Cents;
}
