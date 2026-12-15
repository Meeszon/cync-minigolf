import type { BallId } from '@/domain';
import type { SendResult } from '@/round';

export type Cents = number;

/** The venue's own ids, as its menu gives them. */
export type MenuItemId = string;

export interface MenuItem {
  id: MenuItemId;
  name: string;
  description: string;
  price: Cents;
  /** Which of the app's pictures shows it. */
  picture: string;
  /** The round's coupon can pay for it. */
  freeWithCoupon: boolean;
}

export type MenuCategoryId = string;

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  items: readonly MenuItem[];
}

/** The venue's categories, in the order they are shown. */
export type Menu = readonly MenuCategory[];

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

/** What is typed in the card form; only the payment provider gets to see it. */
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

export type CardRejection = 'declined' | 'unreachable';

/** The venue's bar and its payments. */
export interface OrderService {
  /** What the venue sells now. */
  menu(): Promise<Menu>;
  /**
   * Hands what was typed to the payment provider, which keeps the number and gives back the card
   * to charge, its id the provider's token. A provider with its own fields or Apple Pay sheet
   * takes their result in place of the entry.
   */
  addCard(
    entry: CardEntry,
  ): Promise<{ ok: true; card: PaymentCard } | { ok: false; reason: CardRejection }>;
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
  /** null until it arrives. */
  menu: Menu | null;
  /** The last try to fetch the menu got no answer. */
  menuFailed: boolean;
  cart: readonly OrderLine[];
  category: MenuCategoryId;
  /** Added this visit; guests have no account, so none are on file. */
  cards: readonly PaymentCard[];
  /** '' with no card. */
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

  /** Fetches the menu again after it failed. */
  loadMenu(): Promise<void>;
  setCategory(category: MenuCategoryId): void;
  /** Ignored for what is not on the menu. */
  add(item: MenuItemId): void;
  remove(item: MenuItemId): void;
  /** An open tab moves to it; ignored while placing or closing. */
  pickCard(id: string): void;
  /** Keeps it for this visit and picks it; false when the provider refuses it, or while placing or closing. */
  addCard(entry: CardEntry): Promise<boolean>;
  /** null: back to where you are playing. */
  setTable(table: number | null): void;
  /** True once the order is in; the cart is then empty. False without a card. */
  place(): Promise<boolean>;
  /** Pays the tab and ends the visit, so the cards go; the returned value keeps its lines. */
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
