import { itemOf } from './menu';
import type { Cents, Menu, MenuItem, MenuItemId, OrderLine, OrderMoney, Tab } from './types';

export const lineTotal = (menu: Menu, line: OrderLine): Cents =>
  itemOf(menu, line.item).price * line.count;

export const countOf = (lines: readonly OrderLine[]): number =>
  lines.reduce((sum, line) => sum + line.count, 0);

export function freeItemsOf(
  menu: Menu,
  lines: readonly OrderLine[],
  coupons: number,
): MenuItemId[] {
  return lines
    .flatMap((line) => Array<MenuItem>(line.count).fill(itemOf(menu, line.item)))
    .filter((item) => item.freeWithCoupon)
    .sort((a, b) => b.price - a.price)
    .slice(0, coupons)
    .map((item) => item.id);
}

export function orderMoney(
  menu: Menu,
  lines: readonly OrderLine[],
  freeItems: readonly MenuItemId[],
  taxPercent: number,
): OrderMoney {
  const subtotal = lines.reduce((sum, line) => sum + lineTotal(menu, line), 0);
  const discount = freeItems.reduce((sum, item) => sum + itemOf(menu, item).price, 0);
  const tax = Math.round(((subtotal - discount) * taxPercent) / 100);
  return { subtotal, discount, tax, total: subtotal - discount + tax };
}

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
