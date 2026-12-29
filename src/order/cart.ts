import { NO_MENU } from './menu';
import { countOf, freeItemsOf, orderMoney } from './money';
import type { Menu, MenuItemId, OrderLine, OrderMoney, OrderState } from './types';

export const MOST_OF_ONE = 99;

export interface CartMoney extends OrderMoney {
  freeItems: readonly MenuItemId[];
  count: number;
}

export const countIn = (cart: readonly OrderLine[], item: MenuItemId): number =>
  cart.find((line) => line.item === item)?.count ?? 0;

export const isAllFree = (
  cart: readonly OrderLine[],
  freeItems: readonly MenuItemId[],
  item: MenuItemId,
): boolean => {
  const count = countIn(cart, item);
  return count > 0 && freeItems.filter((free) => free === item).length === count;
};

export function addTo(cart: readonly OrderLine[], item: MenuItemId): readonly OrderLine[] {
  const count = countIn(cart, item);
  if (count === 0) return [...cart, { item, count: 1 }];
  if (count >= MOST_OF_ONE) return cart;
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
  { menu: Menu; coupons: number; taxPercent: number; money: CartMoney }
>();

// The same object until an input changes, so it works as a selector.
export function cartMoney(
  state: Pick<OrderState, 'menu' | 'cart' | 'coupons' | 'taxPercent'>,
): CartMoney {
  const { cart } = state;
  const menu = state.menu ?? NO_MENU;
  const coupons = state.coupons.length;
  const taxPercent = state.taxPercent();
  const last = known.get(cart);
  if (last && last.menu === menu && last.coupons === coupons && last.taxPercent === taxPercent) {
    return last.money;
  }
  const freeItems = freeItemsOf(menu, cart, coupons);
  const money = {
    ...orderMoney(menu, cart, freeItems, taxPercent),
    freeItems,
    count: countOf(cart),
  };
  known.set(cart, { menu, coupons, taxPercent, money });
  return money;
}
