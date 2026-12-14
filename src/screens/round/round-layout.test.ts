import { roundLayout } from '@/theme/layout';

import { roundGeometry } from './round-layout';

// The artboard: 390 × 844, header row 54–98, nav top 844 − 34 − 72.
const artboard = { width: 390, height: 844, headerBottom: 98, navTop: 738, layout: roundLayout };

describe('roundGeometry', () => {
  it('matches the walkthrough on the artboard with four players', () => {
    const g = roundGeometry({ ...artboard, players: 4 });
    expect(g.blockTop).toBe(114);
    expect(g.blockBottom).toBe(730);
    // dialTop −50 + 32: the live spot at 246, the dial's centre 380 under it.
    expect(g.spotY).toBe(246);
    expect(g.cy).toBe(626);
    expect(g.cx).toBe(195);
    expect(g.ballSize).toBe(144);
    // The name: 240 + 12 under the dial's origin (96).
    expect(g.labelTop).toBe(348);
    // The line under the tee: 72 + 83 under the spot.
    expect(g.waitTextTop).toBe(401);
    expect(g.listBottom).toBe(698);
    // The list: heading 20 + 12, box 8 + 4 × 44 + 3 × 4 + 8 = 236 tall, so its top at 462.
    expect(g.listTop).toBe(462);
  });

  it('grows the rows while fixing and gives the rail the room above them (24 clear)', () => {
    const four = roundGeometry({ ...artboard, players: 4 });
    expect(four.fixRowHeight).toBe(52);
    expect(four.introTop).toBe(114);
    // 4 rows 8 taller lift the list's top 32.
    expect(four.introBottom).toBe(462 - 32 - 24);
    // Six players on the 13 mini, the tightest: the rows grow only as far as the rail's cards and
    // caption keep their room (its padding may go).
    const six = roundGeometry({
      ...artboard,
      width: 375,
      height: 812,
      headerBottom: 101,
      navTop: 706,
      players: 6,
    });
    expect(six.fixRowHeight).toBe(51);
    expect(six.introBottom - six.introTop).toBeGreaterThanOrEqual(30 + 108 + 44);
  });

  it('keeps the list rows as they are on a phone with no room to spare', () => {
    // 375 × 667, no notch: the rail already loses its padding.
    const se = roundGeometry({
      ...artboard,
      width: 375,
      height: 667,
      headerBottom: 71,
      navTop: 595,
      players: 6,
    });
    expect(se.fixRowHeight).toBe(44);
  });

  it('makes the ball smaller and sits it higher with six players', () => {
    const g = roundGeometry({ ...artboard, players: 6 });
    expect(g.scale).toBe(0.93);
    expect(g.spotY).toBe(214);
    expect(g.labelTop).toBe(64 + 235 + 12);
    expect(g.listBottom).toBe(730);
  });

  it('moves the dial up on the 13 mini, and keeps the list at the bottom', () => {
    // 375 × 812, safe area 50 / 34: header 57–101, nav top 812 − 34 − 72.
    const g = roundGeometry({
      width: 375,
      height: 812,
      headerBottom: 101,
      navTop: 706,
      players: 4,
      layout: roundLayout,
    });
    const block = g.blockBottom - g.blockTop;
    expect(block).toBe(581);
    // 35 missing: up 23.
    expect(g.spotY).toBe(117 - 18 - 23 + 150);
    expect(g.listBottom).toBe(698 - 32);
    // The name and its cue still clear the list (6 players, the tightest).
    const six = roundGeometry({
      ...artboard,
      width: 375,
      height: 812,
      headerBottom: 101,
      navTop: 706,
      players: 6,
    });
    const listTop = six.listBottom - (20 + 12 + 8 + 6 * 44 + 5 * 4 + 8);
    expect(six.labelTop + 36 + 8 + 16).toBeLessThan(listTop);
  });
});
