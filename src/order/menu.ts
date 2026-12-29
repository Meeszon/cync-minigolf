import type {
  Menu,
  MenuCategoryId,
  MenuItem,
  MenuItemId,
  OrderLine,
  OrderState,
  PlacedLine,
} from './types';

export const NO_MENU: Menu = [];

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

export const withoutEmpty = (menu: Menu): Menu =>
  menu.filter((category) => category.items.length > 0);

export const linesOnMenu = (menu: Menu, lines: readonly OrderLine[]): readonly OrderLine[] =>
  lines.every((line) => isOnMenu(menu, line.item))
    ? lines
    : lines.filter((line) => isOnMenu(menu, line.item));

export function placedLine(menu: Menu, { item, count }: OrderLine): PlacedLine {
  const { name, price, picture } = itemOf(menu, item);
  return { item, count, name, price, picture };
}

export const couponCategory = (menu: Menu): MenuCategoryId | undefined =>
  menu.find((category) => category.items.some((item) => item.freeWithCoupon))?.id;
