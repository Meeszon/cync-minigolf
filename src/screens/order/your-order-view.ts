import { itemOf } from '@/order/menu';
import { tabMoney, usd } from '@/order/money';
import type { Cents, MenuItemId, OrderMoney, OrderState } from '@/order/types';

import { minusUsd, type SumView } from './receipt-view';

type Placed = Pick<OrderState, 'cart' | 'tab' | 'table' | 'round'>;

export interface YourOrderLineView {
  item: MenuItemId;
  name: string;
  price: string;
  /** The price the coupon struck. */
  was: string | null;
  count: number;
}

const orFree = (cents: Cents): string => (cents === 0 ? 'Free' : usd(cents));

export function yourOrderView(
  { cart, tab, table, round }: Placed,
  money: OrderMoney & { freeItem: MenuItemId | null },
) {
  const coupon = { label: 'Coupon', amount: minusUsd(money.discount) };
  const nowhere = table === null && round === null;
  return {
    lines: cart.map(({ item, count }): YourOrderLineView => {
      const { name, price } = itemOf(item);
      const free = money.freeItem === item;
      const full = price * count;
      return {
        item,
        name,
        count,
        price: free ? orFree(full - price) : usd(full),
        was: free ? usd(full) : null,
      };
    }),
    sums: [
      { label: 'Subtotal', amount: usd(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: 'Sales tax', amount: usd(money.tax) },
    ] satisfies SumView[],
    total: orFree(money.total),
    nowhere,
    button: nowhere
      ? 'Scan your table'
      : `${tab ? 'Add to tab' : 'Open tab'} · ${orFree(money.total)}`,
    /** What the tab comes to with this order on it. */
    tabAfter: tab ? usd(tabMoney(tab).total + money.total) : null,
  };
}
