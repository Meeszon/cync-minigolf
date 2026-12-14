import { backToTabs, fadeStrength, tabsTopAt } from './menu-scroll';

describe('menu scroll', () => {
  it('scrolls the tabs up until they stick, and down with a pull past the top', () => {
    expect(tabsTopAt(0, 344, 113)).toBe(344);
    expect(tabsTopAt(100, 344, 113)).toBe(244);
    expect(tabsTopAt(231, 344, 113)).toBe(113);
    expect(tabsTopAt(600, 344, 113)).toBe(113);
    expect(tabsTopAt(-20, 344, 113)).toBe(364);
  });

  it('grows the fade under the tabs in over the first stretch of scroll', () => {
    expect(fadeStrength(-10, 40)).toBe(0);
    expect(fadeStrength(0, 40)).toBe(0);
    expect(fadeStrength(20, 40)).toBe(0.5);
    expect(fadeStrength(40, 40)).toBe(1);
    expect(fadeStrength(300, 40)).toBe(1);
  });

  it('scrolls back on a switch only when the tabs are stuck', () => {
    expect(backToTabs(120, 231)).toBe(0);
    expect(backToTabs(231, 231)).toBe(0);
    expect(backToTabs(500, 231)).toBe(269);
  });
});
