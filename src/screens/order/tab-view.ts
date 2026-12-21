import { t } from '@/copy';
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

export function tipOptions(tab: Tab): TipOption[] {
  const copy = t().order.closing;
  return TIPS.map((percent) => ({
    percent,
    label: percent === 0 ? copy.noTip : copy.percent(percent),
    amount: formatMoney(tipOf(tab, percent), { whole: percent === 0 }),
  }));
}

export function closingView(tab: Tab, tipPercent: number) {
  const soFar = tabMoney(tab).total;
  const tip = tipOf(tab, tipPercent);
  const { sums } = t().order;
  return {
    sums: [
      { label: sums.tabSoFar, amount: formatMoney(soFar) },
      { label: sums.tip(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    total: soFar + tip,
  };
}

export function allLines(tab: Tab): OrderLine[] {
  const counts = new Map<MenuItemId, number>();
  for (const { item, count } of tab.orders.flatMap((order) => order.lines)) {
    counts.set(item, (counts.get(item) ?? 0) + count);
  }
  return Array.from(counts, ([item, count]) => ({ item, count }));
}

export function closedView(menu: Menu, { tab, tip, tipPercent, total }: ClosedTab) {
  const copy = t().order;
  const { sums } = copy;
  const money = tabMoney(tab);
  const inRound = tab.orders.some((order) => order.hole !== null);
  const freeItems = tab.orders.reduce((n, order) => n + order.freeItems.length, 0);
  const coupon = { label: sums.coupon(freeItems), amount: formatMoneyOff(money.discount) };
  return {
    orders: copy.closed.orders(tab.orders.length, inRound),
    lines: lineViews(menu, allLines(tab)),
    sums: [
      { label: sums.subtotal, amount: formatMoney(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: sums.tax, amount: formatMoney(money.tax) },
      { label: sums.tip(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    paid: formatMoney(total),
  };
}
