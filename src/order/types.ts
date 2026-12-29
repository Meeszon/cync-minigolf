import type { BallId, CouponId } from '@/domain';
import type { SendResult } from '@/round';

export type Cents = number;

export type MenuItemId = string;

export interface MenuItem {
  id: MenuItemId;
  name: string;
  description: string;
  price: Cents;
  picture: string;
  freeWithCoupon: boolean;
}

export type MenuCategoryId = string;

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  items: readonly MenuItem[];
}

export type Menu = readonly MenuCategory[];

export interface OrderLine {
  item: MenuItemId;
  count: number;
}

export interface PlacedLine extends OrderLine {
  name: string;
  price: Cents;
  picture: string;
}

export interface OrderMoney {
  subtotal: Cents;
  discount: Cents;
  tax: Cents;
  total: Cents;
}

export type CardBrand = 'visa' | 'mastercard';

export interface PaymentCard {
  id: string;
  brand: CardBrand;
  last4: string;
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
  at: number;
  lines: readonly PlacedLine[];
  money: OrderMoney;
  freeItems: readonly MenuItemId[];
  table: number | null;
  hole: number | null;
  delivered: boolean;
}

export interface Tab {
  card: PaymentCard;
  orders: readonly PlacedOrder[];
}

export type OrderRejection = 'declined' | 'couponUsed' | 'unreachable';

export interface OrderRequest {
  lines: readonly OrderLine[];
  money: OrderMoney;
  freeItems: readonly MenuItemId[];
  table: number | null;
  hole: number | null;
  card: PaymentCard;
  coupons: readonly OrderCoupon[];
}

export type CardRejection = 'declined' | 'unreachable';

export type CardAdded = { ok: true } | { ok: false; reason: CardRejection | null };

export interface OrderService {
  menu(): Promise<Menu>;
  addCard(
    entry: CardEntry,
  ): Promise<{ ok: true; card: PaymentCard } | { ok: false; reason: CardRejection }>;
  place(
    request: OrderRequest,
  ): Promise<{ ok: true; id: string; at: number } | { ok: false; reason: OrderRejection }>;
  closeTab(
    tab: Tab,
    tip: Cents,
  ): Promise<{ ok: true } | { ok: false; reason: 'declined' | 'unreachable' }>;
  onDelivered(
    listener: (orderId: string) => void,
    waiting: readonly Pick<PlacedOrder, 'id' | 'at'>[],
  ): () => void;
}

export type RedeemCoupon = (coupons: readonly CouponId[]) => Promise<SendResult>;

export interface OrderRound {
  hole: number;
}

export interface OrderCoupon {
  id: CouponId;
  roundId: string;
  colorName?: string;
}

export interface RoundStanding {
  roundId: string | null;
  holes: Readonly<Record<BallId, number>>;
}

export interface TableMark extends RoundStanding {
  at: number;
}

export interface OrderState {
  menu: Menu | null;
  menuFailed: boolean;
  cart: readonly OrderLine[];
  category: MenuCategoryId;
  cards: readonly PaymentCard[];
  cardId: string;
  tab: Tab | null;
  paid: Cents | null;
  table: number | null;
  tableMark: TableMark | null;
  round: OrderRound | null;
  coupons: readonly OrderCoupon[];
  helpSeen: boolean;
  placing: boolean;
  closing: boolean;
  refused: OrderRejection | null;

  loadMenu(): Promise<void>;
  setCategory(category: MenuCategoryId): void;
  add(item: MenuItemId): void;
  remove(item: MenuItemId): void;
  pickCard(id: string): void;
  addCard(entry: CardEntry): Promise<CardAdded>;
  setTable(table: number | null): void;
  place(): Promise<boolean>;
  closeTab(tipPercent: number): Promise<ClosedTab | null>;
  setRound(round: OrderRound | null): void;
  setCoupons(coupons: readonly OrderCoupon[]): void;
  setTableMark(mark: TableMark): void;
  seeHelp(): void;
  taxPercent(): number;
  clear(): void;
}

export interface ClosedTab {
  tab: Tab;
  tipPercent: number;
  tip: Cents;
  total: Cents;
}
