import { itemOf } from '@/order/menu';
import { tabMoney, usd } from '@/order/money';
import type { Menu, MenuItemId, OrderMoney, OrderState } from '@/order/types';

import { totalText } from './order-view';
import { minusUsd, type SumView } from './receipt-view';

type Placed = Pick<OrderState, 'cart' | 'tab' | 'table' | 'round'>;

export interface YourOrderLineView {
  item: MenuItemId;
  name: string;
  /** Its picture key. */
  picture: string;
  price: string;
  /** The price the coupon struck. */
  was: string | null;
  count: number;
}

export function yourOrderView(
  menu: Menu,
  { cart, tab, table, round }: Placed,
  money: OrderMoney & { freeItem: MenuItemId | null },
) {
  const coupon = { label: 'Coupon', amount: minusUsd(money.discount) };
  const nowhere = table === null && round === null;
  return {
    lines: cart.map(({ item, count }): YourOrderLineView => {
      const { name, price, picture } = itemOf(menu, item);
      const free = money.freeItem === item;
      const full = price * count;
      return {
        item,
        name,
        picture,
        count,
        price: free ? totalText(full - price) : usd(full),
        was: free ? usd(full) : null,
      };
    }),
    sums: [
      { label: 'Subtotal', amount: usd(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: 'Sales tax', amount: usd(money.tax) },
    ] satisfies SumView[],
    total: totalText(money.total),
    nowhere,
    button: nowhere
      ? 'Scan your table'
      : `${tab ? 'Add to tab' : 'Open tab'} · ${totalText(money.total)}`,
    /** What the tab comes to with this order on it. */
    tabAfter: tab ? usd(tabMoney(tab).total + money.total) : null,
  };
}
