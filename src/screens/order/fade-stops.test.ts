import type { Stop } from '@/components/edge-fade-stops';

import { clipStops, menuMaskStops } from './fade-stops';

const edges = { topGone: 100, topFull: 160, bottomGone: 80, bottomFull: 140 };
const shape = {
  edges,
  height: 800,
  scrollY: 0,
  tabsTop: 400,
  strength: 1,
  aboveTabs: 12,
  tabs: 48,
  fade: 48,
  seam: 1,
};

const ascending = (stops: readonly Stop[]) =>
  stops.every(([y], i) => i === 0 || y >= stops[i - 1][0]);

describe('fade stops', () => {
  it('clips with the values at both ends', () => {
    expect(
      clipStops(
        [
          [0, 0],
          [10, 1],
        ],
        5,
        20,
      ),
    ).toEqual([
      [5, 0.5],
      [10, 1],
      [20, 1],
    ]);
    expect(clipStops([[0, 1]], 5, 5)).toEqual([]);
  });

  it('hides the content from just above the tabs to their bottom, then fades it back in', () => {
    const stops = menuMaskStops({ ...shape, strength: 0.25 });
    expect(ascending(stops)).toBe(true);
    expect(stops).toContainEqual([388, 0]);
    expect(stops).toContainEqual([448, 0]);
    expect(stops).toContainEqual([448, 0.75]);
    expect(stops.at(-1)).toEqual([800, 0]);
  });

  it('follows the screen down the content as it scrolls', () => {
    const stops = menuMaskStops({ ...shape, scrollY: 1000, tabsTop: 1000 });
    expect(ascending(stops)).toBe(true);
    expect(stops.at(-1)).toEqual([1800, 0]);
    expect(stops).toContainEqual([1000 + 800 - 140, 1]);
  });
});
