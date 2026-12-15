import { FAKE_MENU } from './fake-order-service';
import { couponCategory, isOnMenu, itemOf } from './menu';

describe('the menu', () => {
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
