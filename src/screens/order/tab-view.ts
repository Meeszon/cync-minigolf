import { formatMoney, formatMoneyOff } from '@/format';
import { tabMoney, tipOf } from '@/order/money';
import type { ClosedTab, Menu, MenuItemId, OrderLine, Tab } from '@/order/types';

import { lineViews, orderLineViews, orderTime, type LineView, type SumView } from './receipt-view';

export const FIRST_TIP = 18;
const TIPS = [0, 15, FIRST_TIP, 20] as const;

export interface TabGroup {
  id: string;
  time: string;
  delivered: boolean;
  lines: LineView[];
}

export interface TipOption {
  percent: number;
  label: string;
  amount: string;
}

export const tabGroups = (menu: Menu, tab: Tab): TabGroup[] =>
  tab.orders.map((order) => ({
    id: order.id,
    time: orderTime(order),
    delivered: order.delivered,
    lines: orderLineViews(menu, order),
  }));

export const tipOptions = (tab: Tab): TipOption[] =>
  TIPS.map((percent) => ({
    percent,
    label: percent === 0 ? 'No tip' : `${percent}%`,
    amount: formatMoney(tipOf(tab, percent), { whole: percent === 0 }),
  }));

const tipLabel = (percent: number): string => (percent === 0 ? 'Tip' : `Tip (${percent}%)`);

export function closingView(tab: Tab, tipPercent: number) {
  const soFar = tabMoney(tab).total;
  const tip = tipOf(tab, tipPercent);
  return {
    sums: [
      { label: 'Tab so far', amount: formatMoney(soFar) },
      { label: tipLabel(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    total: soFar + tip,
  };
}

/** Every order's lines as one list, the same item on one line. */
export function allLines(tab: Tab): OrderLine[] {
  const counts = new Map<MenuItemId, number>();
  for (const { item, count } of tab.orders.flatMap((order) => order.lines)) {
    counts.set(item, (counts.get(item) ?? 0) + count);
  }
  return Array.from(counts, ([item, count]) => ({ item, count }));
}

export function closedView(menu: Menu, { tab, tip, tipPercent, total }: ClosedTab) {
  const money = tabMoney(tab);
  const orders = tab.orders.length === 1 ? '1 order' : `${tab.orders.length} orders`;
  const inRound = tab.orders.some((order) => order.hole !== null);
  const coupon = { label: 'Coupon', amount: formatMoneyOff(money.discount) };
  return {
    orders: inRound ? `${orders} this round` : orders,
    lines: lineViews(menu, allLines(tab)),
    sums: [
      { label: 'Subtotal', amount: formatMoney(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: 'Sales tax', amount: formatMoney(money.tax) },
      { label: tipLabel(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    paid: formatMoney(total),
  };
}
