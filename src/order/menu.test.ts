import { FAKE_MENU } from './fake-order-service';
import { couponCategory, isOnMenu, itemOf } from './menu';

describe('the menu', () => {
  const items = FAKE_MENU.flatMap((category) => category.items);

  it('has every item once, priced in whole cents', () => {
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    for (const item of items) {
      expect(Number.isInteger(item.price) && item.price > 0).toBe(true);
      expect(itemOf(FAKE_MENU, item.id)).toBe(item);
    }
  });

  it('lets the coupon pay for drinks only', () => {
    expect(itemOf(FAKE_MENU, 'cappuccino').freeWithCoupon).toBe(true);
    expect(itemOf(FAKE_MENU, 'fries').freeWithCoupon).toBe(false);
    expect(itemOf(FAKE_MENU, 'cookie').freeWithCoupon).toBe(false);
  });

  it('opens Order your drink on the first category the coupon pays from', () => {
    expect(couponCategory(FAKE_MENU)).toBe('drinks');
    expect(couponCategory([])).toBeUndefined();
  });

  it('knows what is not on it', () => {
    expect(isOnMenu(FAKE_MENU, 'cola')).toBe(true);
    expect(isOnMenu(FAKE_MENU, 'oysters')).toBe(false);
    expect(isOnMenu(FAKE_MENU, undefined)).toBe(false);
    expect(() => itemOf(FAKE_MENU, 'oysters')).toThrow();
  });
});
