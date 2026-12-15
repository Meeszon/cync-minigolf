import { NO_MENU } from './menu';
import { countOf, freeItemOf, orderMoney } from './money';
import type { Menu, MenuItemId, OrderLine, OrderMoney, OrderState } from './types';

export interface CartMoney extends OrderMoney {
  freeItem: MenuItemId | null;
  count: number;
}

export const countIn = (cart: readonly OrderLine[], item: MenuItemId): number =>
  cart.find((line) => line.item === item)?.count ?? 0;

export function addTo(cart: readonly OrderLine[], item: MenuItemId): readonly OrderLine[] {
  if (countIn(cart, item) === 0) return [...cart, { item, count: 1 }];
  return cart.map((line) => (line.item === item ? { item, count: line.count + 1 } : line));
}

export function removeFrom(cart: readonly OrderLine[], item: MenuItemId): readonly OrderLine[] {
  if (countIn(cart, item) === 0) return cart;
  return cart
    .map((line) => (line.item === item ? { item, count: line.count - 1 } : line))
    .filter((line) => line.count > 0);
}

const known = new WeakMap<
  readonly OrderLine[],
  { menu: Menu; coupon: boolean; taxPercent: number; money: CartMoney }
>();

/** The same object until the cart, the menu, the coupon or the tax changes, so it works as a selector. */
export function cartMoney(
  state: Pick<OrderState, 'menu' | 'cart' | 'round' | 'taxPercent'>,
): CartMoney {
  const { cart } = state;
  // The cart holds only what is on the menu, so it is empty until the menu is in.
  const menu = state.menu ?? NO_MENU;
  const coupon = state.round?.coupon ?? false;
  const taxPercent = state.taxPercent();
  const last = known.get(cart);
  if (last && last.menu === menu && last.coupon === coupon && last.taxPercent === taxPercent) {
    return last.money;
  }
  const freeItem = freeItemOf(menu, cart, coupon);
  const money = { ...orderMoney(menu, cart, freeItem, taxPercent), freeItem, count: countOf(cart) };
  known.set(cart, { menu, coupon, taxPercent, money });
  return money;
}
