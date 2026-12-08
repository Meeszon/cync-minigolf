import { itemOf, isDrink } from './menu';
import type { Cents, MenuItemId, OrderLine, OrderMoney, Tab } from './types';

export const usd = (cents: Cents): string => `$${(cents / 100).toFixed(2)}`;

export const lineTotal = (line: OrderLine): Cents => itemOf(line.item).price * line.count;

export const countOf = (lines: readonly OrderLine[]): number =>
  lines.reduce((sum, line) => sum + line.count, 0);

/** The drink the coupon pays for: the priciest one, the first of equals. */
export function freeItemOf(lines: readonly OrderLine[], coupon: boolean): MenuItemId | null {
  if (!coupon) return null;
  const drinks = lines.map((line) => itemOf(line.item)).filter((item) => isDrink(item.id));
  if (drinks.length === 0) return null;
  return drinks.reduce((best, item) => (item.price > best.price ? item : best)).id;
}

export function orderMoney(
  lines: readonly OrderLine[],
  freeItem: MenuItemId | null,
  taxPercent: number,
): OrderMoney {
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const discount = freeItem ? itemOf(freeItem).price : 0;
  const tax = Math.round(((subtotal - discount) * taxPercent) / 100);
  return { subtotal, discount, tax, total: subtotal - discount + tax };
}

/** Everything on the tab so far, before the tip. */
export function tabMoney(tab: Tab): OrderMoney {
  const sum = (key: keyof OrderMoney) => tab.orders.reduce((n, order) => n + order.money[key], 0);
  return {
    subtotal: sum('subtotal'),
    discount: sum('discount'),
    tax: sum('tax'),
    total: sum('total'),
  };
}

export function tipOf(tab: Tab, percent: number): Cents {
  const { subtotal, discount } = tabMoney(tab);
  return Math.round(((subtotal - discount) * percent) / 100);
}
