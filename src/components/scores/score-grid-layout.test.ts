import { scoresColors, scoresLayout } from '@/theme/tokens';

import { heatTile } from './heat';
import { edgeFades, scoreGridMetrics } from './score-grid-layout';

// The artboard: 390 wide, the card 16 in from each side; under the header (98) by 18 to 8 above
// the nav (738): 116 to 730.
const artboard = { width: 390 - 32, height: 730 - 116, layout: scoresLayout };
// The 13 mini: 375 wide; header ends at 101, nav top 812 − 34 − 72 = 706.
const mini = { width: 375 - 32, height: 706 - 8 - 119, layout: scoresLayout };

describe('scoreGridMetrics', () => {
  it('fits 18 holes exactly on the artboard (the walkthrough’s compact rows)', () => {
    const m = scoreGridMetrics({ ...artboard, holes: 18, players: 4 });
    expect(m.rowHeight).toBe(23);
    expect(m.tileHeight).toBe(18);
    // 16 + 18 × 23 + 17 × 2 + 8 (the front / back nine gap).
    expect(m.boxHeight).toBe(472);
    expect(m.height).toBe(74 + 472 + 12 + 56);
    expect(m.scrollsVertically).toBe(false);
    expect(m.splitBefore).toBe(10);
  });

  it('closes the rows up on the 13 mini so the card still fits above the nav', () => {
    const m = scoreGridMetrics({ ...mini, holes: 18, players: 4 });
    // 35 points short: two points off each row.
    expect(m.rowHeight).toBe(21);
    expect(m.tileHeight).toBe(18);
    expect(m.height).toBeLessThanOrEqual(mini.height);
    expect(m.scrollsVertically).toBe(false);
  });

  it('never squeezes a row under its tile; a much shorter phone scrolls up and down', () => {
    const m = scoreGridMetrics({ ...mini, height: 450, holes: 18, players: 4 });
    expect(m.rowHeight).toBe(20);
    expect(m.scrollsVertically).toBe(true);
  });

  it('takes the taller rows for 9 holes, with room to spare', () => {
    const m = scoreGridMetrics({ ...mini, holes: 9, players: 3 });
    expect(m).toMatchObject({ rowHeight: 32, rowGap: 4, tileHeight: 26, largeTiles: true });
    expect(m.splitBefore).toBeNull();
    expect(m.boxHeight).toBe(16 + 9 * 32 + 8 * 4);
    expect(m.scrollsVertically).toBe(false);
  });

  it('shares the width between up to 3 players, and nothing scrolls', () => {
    const m = scoreGridMetrics({ ...artboard, holes: 18, players: 3 });
    // 358 − 40 for the holes = 318; less the end padding (8) and two gaps of 6.
    expect(m.columnWidth).toBeCloseTo((318 - 8 - 12) / 3);
    expect(m.columnGap).toBe(6);
    expect(m.scrolls).toBe(false);
    expect(m.snapOffsets).toEqual([]);
    const two = scoreGridMetrics({ ...mini, holes: 18, players: 2 });
    expect(two.columnWidth).toBeCloseTo((303 - 8 - 6) / 2);
  });

  it('keeps 84 per column from 4 players and scrolls sideways, resting on a column', () => {
    const four = scoreGridMetrics({ ...artboard, holes: 18, players: 4 });
    expect(four).toMatchObject({ columnWidth: 84, columnGap: 4, scrolls: true });
    // 4 × 84 + 3 × 4 + 8 = 356 in 318.
    expect(four.contentWidth).toBe(356);
    expect(four.maxScroll).toBe(38);
    expect(four.snapOffsets).toEqual([0, 38]);

    const six = scoreGridMetrics({ ...mini, holes: 18, players: 6 });
    // 6 × 84 + 5 × 4 + 8 = 532 in 303.
    expect(six.maxScroll).toBe(229);
    expect(six.snapOffsets).toEqual([0, 88, 176, 229]);
  });
});

describe('edgeFades', () => {
  const fade = { start: 20, end: 36 };

  it('shows no fade on the side there is nothing more', () => {
    expect(edgeFades(0, 229, fade)).toEqual({ start: 0, end: 1 });
    expect(edgeFades(229, 229, fade)).toEqual({ start: 1, end: 0 });
  });

  it('brings each fade in with the finger', () => {
    expect(edgeFades(10, 229, fade).start).toBe(0.5);
    expect(edgeFades(229 - 18, 229, fade).end).toBe(0.5);
  });

  it('never fades a grid that does not scroll', () => {
    expect(edgeFades(0, 0, fade)).toEqual({ start: 0, end: 0 });
  });
});

describe('heatTile', () => {
  const tile = (n: number) => heatTile(n, scoresColors, '#17602F', '#FFFFFF');

  it('makes a hole in one solid white with the number in the venue ink', () => {
    expect(tile(1)).toEqual({ fill: '#FFFFFF', color: '#17602F' });
  });

  it('gets darker with every stroke, darker than the ground from 5', () => {
    expect([2, 3, 4, 5, 9].map((n) => tile(n).fill)).toEqual([
      'rgba(255,255,255,0.28)',
      'rgba(255,255,255,0.15)',
      'rgba(255,255,255,0.06)',
      'rgba(0,0,0,0.22)',
      'rgba(0,0,0,0.22)',
    ]);
    expect(tile(3).color).toBe('#FFFFFF');
  });
});
