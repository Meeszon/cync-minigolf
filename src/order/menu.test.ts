import { MENU, isDrink, isOnMenu, itemOf } from './menu';

describe('the menu', () => {
  const items = MENU.flatMap((category) => category.items);

  it('has every item once, priced in whole cents', () => {
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    for (const item of items) {
      expect(Number.isInteger(item.price) && item.price > 0).toBe(true);
      expect(itemOf(item.id)).toBe(item);
    }
  });

  it('knows its drinks', () => {
    expect(isDrink('cappuccino')).toBe(true);
    expect(isDrink('fries')).toBe(false);
    expect(isDrink('cookie')).toBe(false);
  });

  it('knows what is not on it', () => {
    expect(isOnMenu('cola')).toBe(true);
    expect(isOnMenu('oysters')).toBe(false);
    expect(isOnMenu(undefined)).toBe(false);
  });
});
