import { heatTile, scoresColors } from './heat';
import { edgeFades, scoreGridMetrics, scoresLayout } from './score-grid-layout';

const artboard = { width: 390 - 32, height: 730 - 116, layout: scoresLayout };
const mini = { width: 375 - 32, height: 706 - 8 - 119, layout: scoresLayout };

describe('scoreGridMetrics', () => {
  it('closes the rows up on the 13 mini so the card still fits above the nav', () => {
    const m = scoreGridMetrics({ ...mini, holes: 18, players: 4 });
    expect(m.rowHeight).toBe(21);
    expect(m.tileHeight).toBe(18);
    expect(m.height).toBeLessThanOrEqual(mini.height);
    expect(m.scrollsVertically).toBe(false);
  });

  it('never squeezes a row under its tile; a much shorter phone scrolls up and down', () => {
    const m = scoreGridMetrics({ ...mini, height: 450, holes: 18, players: 4 });
    expect(m.rowHeight).toBe(20);
    expect(m.shownHeight).toBe(450);
    expect(m.scrollsVertically).toBe(true);
  });

  it('takes the taller rows for 9 holes, with room to spare', () => {
    const m = scoreGridMetrics({ ...mini, holes: 9, players: 3 });
    expect(m).toMatchObject({ rowHeight: 32, rowGap: 4, tileHeight: 26, largeTiles: true });
    expect(m.splitBefore).toBeNull();
    expect(m.boxHeight).toBe(16 + 9 * 32 + 8 * 4);
    expect(m.scrollsVertically).toBe(false);
  });

  it('gives the rows some of a bigger phone’s extra room, at most 4 each', () => {
    expect(scoreGridMetrics({ ...mini, holes: 18, players: 4 }).rowHeight).toBe(21);
    const tall = { ...mini, height: mini.height + 171, extra: 171 };
    expect(scoreGridMetrics({ ...tall, holes: 18, players: 4 }).rowHeight).toBe(27);
    expect(scoreGridMetrics({ ...tall, holes: 9, players: 4 }).rowHeight).toBe(36);
  });

  it('shares the width between up to 4 players, and nothing scrolls', () => {
    const m = scoreGridMetrics({ ...artboard, holes: 18, players: 3 });
    expect(m.columnWidth).toBeCloseTo((318 - 8 - 12) / 3);
    expect(m.columnGap).toBe(6);
    expect(m.scrolls).toBe(false);
    expect(m.snapOffsets).toEqual([]);
    const two = scoreGridMetrics({ ...mini, holes: 18, players: 2 });
    expect(two.columnWidth).toBeCloseTo((303 - 8 - 6) / 2);
    const four = scoreGridMetrics({ ...mini, holes: 18, players: 4 });
    expect(four.columnWidth).toBeCloseTo((303 - 8 - 18) / 4);
    expect(four.scrolls).toBe(false);
  });

  it('keeps 84 per column from 5 players and scrolls sideways, resting on a column', () => {
    const five = scoreGridMetrics({ ...artboard, holes: 18, players: 5 });
    expect(five).toMatchObject({ columnWidth: 84, columnGap: 4, scrolls: true });
    expect(five.contentWidth).toBe(444);
    expect(five.maxScroll).toBe(126);
    expect(five.snapOffsets).toEqual([0, 88, 126]);

    const six = scoreGridMetrics({ ...mini, holes: 18, players: 6 });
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
