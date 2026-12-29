import { isBallColor } from '@/domain';

import { isExpiry } from './card';
import { MOST_OF_ONE } from './cart';
import { NO_MENU, isOnMenu, linesOnMenu, placedLine } from './menu';
import { DAY_OVER, deliverPast, isLeftOpen } from './tab';
import { isTable } from './table-code';
import type {
  Cents,
  Menu,
  MenuItemId,
  OrderCoupon,
  OrderLine,
  OrderMoney,
  OrderState,
  PaymentCard,
  PlacedLine,
  PlacedOrder,
  Tab,
  TableMark,
} from './types';

export type SavedOrder = Pick<
  OrderState,
  'cart' | 'cards' | 'cardId' | 'tab' | 'table' | 'tableMark' | 'coupons' | 'helpSeen'
>;

type Raw = Record<string, unknown>;

const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null;
const isCents = (value: unknown): value is Cents => Number.isInteger(value) && Number(value) >= 0;
const isHole = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0;
const isTime = (value: unknown): value is number => Number.isFinite(value);

function listOf<T>(value: unknown, read: (entry: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) return null;
  const entries = value.map(read);
  return entries.every((entry) => entry !== null) ? (entries as T[]) : null;
}

const itemFrom = (value: unknown): MenuItemId | null => (typeof value === 'string' ? value : null);

function lineFrom(value: unknown): OrderLine | null {
  if (!isRaw(value)) return null;
  const { count } = value;
  const item = itemFrom(value.item);
  if (item === null || !Number.isInteger(count) || Number(count) < 1) return null;
  return { item, count: Number(count) };
}

function placedLineFrom(value: unknown, menu: Menu): PlacedLine | null {
  const line = lineFrom(value);
  if (!line || !isRaw(value)) return null;
  const { name, price, picture } = value;
  if (typeof name === 'string' && isCents(price) && typeof picture === 'string') {
    return { ...line, name, price, picture };
  }
  return isOnMenu(menu, line.item) ? placedLine(menu, line) : null;
}

const unique = <T extends OrderLine>(lines: T[] | null): T[] | null =>
  lines && new Set(lines.map((line) => line.item)).size === lines.length ? lines : null;

function cartFrom(value: unknown, menu: Menu | null): readonly OrderLine[] | null {
  const lines = unique(listOf(value, lineFrom))?.map(({ item, count }) => ({
    item,
    count: Math.min(count, MOST_OF_ONE),
  }));
  if (!lines) return null;
  return menu ? linesOnMenu(menu, lines) : lines;
}

function cardFrom(value: unknown): PaymentCard | null {
  if (!isRaw(value)) return null;
  const { id, brand, last4, expires } = value;
  if (typeof id !== 'string' || (brand !== 'visa' && brand !== 'mastercard')) return null;
  if (typeof last4 !== 'string' || !/^\d{4}$/.test(last4)) return null;
  if (typeof expires !== 'string' || !isExpiry(expires)) return null;
  return { id, brand, last4, expires };
}

function moneyFrom(value: unknown): OrderMoney | null {
  if (!isRaw(value)) return null;
  const { subtotal, discount, tax, total } = value;
  if (!isCents(subtotal) || !isCents(discount) || !isCents(tax) || !isCents(total)) return null;
  return { subtotal, discount, tax, total };
}

function placedFrom(value: unknown, menu: Menu | null): PlacedOrder | null {
  if (!isRaw(value)) return null;
  const { id, at, freeItem, table, hole, delivered } = value;
  const lines = unique(listOf(value.lines, (line) => placedLineFrom(line, menu ?? NO_MENU)));
  const money = moneyFrom(value.money);
  const before = typeof freeItem === 'string' ? [freeItem] : [];
  const freeItems = value.freeItems === undefined ? before : listOf(value.freeItems, itemFrom);
  if (typeof id !== 'string' || !isTime(at) || !lines?.length || !money || !freeItems) return null;
  if (table !== null && !isTable(table)) return null;
  if (hole !== null && !isHole(hole)) return null;
  return { id, at, lines, money, freeItems, table, hole, delivered: delivered === true };
}

function tabFrom(value: unknown, now: number, menu: Menu | null): Tab | null {
  if (!isRaw(value)) return null;
  const card = cardFrom(value.card);
  const orders = listOf(value.orders, (entry) => placedFrom(entry, menu));
  if (!card || !orders?.length) return null;
  const tab = { card, orders };
  return isLeftOpen(tab, now) ? null : deliverPast(tab, now, null);
}

function couponFrom(value: unknown): OrderCoupon | null {
  if (!isRaw(value)) return null;
  const { id, roundId, colorName } = value;
  if (typeof id !== 'string' || typeof roundId !== 'string') return null;
  return isBallColor(colorName) ? { id, roundId, colorName } : { id, roundId };
}

function markFrom(value: unknown): TableMark | null {
  if (!isRaw(value) || !isTime(value.at) || !isRaw(value.holes)) return null;
  const roundId = typeof value.roundId === 'string' ? value.roundId : null;
  const { at } = value;
  const holes = Object.entries(value.holes).filter((entry): entry is [string, number] =>
    isHole(entry[1]),
  );
  return { at, roundId, holes: Object.fromEntries(holes) };
}

export function writeOrder(state: SavedOrder, now: number): string {
  const { cart, cards, cardId, tab, table, tableMark, coupons, helpSeen } = state;
  return JSON.stringify({
    cart,
    cards,
    cardId,
    tab,
    table,
    tableMark,
    coupons,
    helpSeen,
    savedAt: now,
  });
}

export function readOrder(
  json: string | null,
  now: number,
  menu: Menu | null,
): Partial<SavedOrder> {
  let raw: unknown;
  try {
    raw = json && JSON.parse(json);
  } catch {
    return {};
  }
  if (!isRaw(raw)) return {};
  const saved: Partial<SavedOrder> = { tab: tabFrom(raw.tab, now, menu) };
  const cart = cartFrom(raw.cart, menu);
  if (cart) saved.cart = cart;
  const cards = listOf(raw.cards, cardFrom);
  const sameVisit = isTime(raw.savedAt) && now - raw.savedAt <= DAY_OVER;
  if (cards?.length && sameVisit) {
    saved.cards = cards;
    saved.cardId = (cards.find((card) => card.id === raw.cardId) ?? cards[0]).id;
  }
  const coupons = listOf(raw.coupons, couponFrom);
  if (coupons && sameVisit) saved.coupons = coupons;
  if (raw.helpSeen === true && sameVisit) saved.helpSeen = true;
  const tableMark = markFrom(raw.tableMark);
  if (isTable(raw.table) && tableMark && now - tableMark.at <= DAY_OVER) {
    saved.table = raw.table;
    saved.tableMark = tableMark;
  }
  return saved;
}
