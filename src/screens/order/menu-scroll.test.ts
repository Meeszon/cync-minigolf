import { backToTabs, fadeStrength, tabsAt } from './menu-scroll';

describe('menu scroll', () => {
  it('leaves the tabs at their place in the content until they stick, then holds them', () => {
    const onScreen = (y: number) => tabsAt(y, 344, 113) - y;
    expect(tabsAt(0, 344, 113)).toBe(344);
    expect(tabsAt(100, 344, 113)).toBe(344);
    expect(tabsAt(-20, 344, 113)).toBe(344);
    expect(onScreen(-20)).toBe(364);
    expect(onScreen(100)).toBe(244);
    expect(onScreen(231)).toBe(113);
    expect(onScreen(600)).toBe(113);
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
