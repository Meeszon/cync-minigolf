import type { Menu, MenuCategoryId, MenuItem, MenuItemId, OrderState } from './types';

/** Before the venue's menu is in. */
export const NO_MENU: Menu = [];

/** A selector: the menu, empty only before it is in, while Order shows its ground. */
export const menuOf = (state: Pick<OrderState, 'menu'>): Menu => state.menu ?? NO_MENU;

const indexes = new WeakMap<Menu, Map<MenuItemId, MenuItem>>();

function indexOf(menu: Menu): Map<MenuItemId, MenuItem> {
  let index = indexes.get(menu);
  if (!index) {
    index = new Map(menu.flatMap((category) => category.items).map((item) => [item.id, item]));
    indexes.set(menu, index);
  }
  return index;
}

export function itemOf(menu: Menu, id: MenuItemId): MenuItem {
  const item = indexOf(menu).get(id);
  if (!item) throw new Error(`Not on the menu: ${id}`);
  return item;
}

export const isOnMenu = (menu: Menu, id: unknown): id is MenuItemId =>
  typeof id === 'string' && indexOf(menu).has(id);

/** The first category the coupon can pay from, where Order your drink opens. */
export const couponCategory = (menu: Menu): MenuCategoryId | undefined =>
  menu.find((category) => category.items.some((item) => item.freeWithCoupon))?.id;
