import { fixLayout, roundLayout } from '@/theme/layout';

import { roundGeometry } from './round-layout';

const artboard = { width: 390, height: 844, headerBottom: 98, navTop: 738, layout: roundLayout };
const mini = { ...artboard, width: 375, height: 812, headerBottom: 101, navTop: 706 };
const se = { ...artboard, width: 375, height: 667, headerBottom: 71, navTop: 595 };

describe('roundGeometry', () => {
  it('keeps the list rows as they are on a phone with no room to spare', () => {
    expect(roundGeometry({ ...se, players: 6 }).fixRowHeight).toBe(44);
  });

  describe.each([
    ['the 13 mini', mini],
    ['the artboard', artboard],
    ['a 375 × 667 phone', se],
  ])('Fix a score on %s', (_, phone) => {
    const { rail } = fixLayout;
    const line = 22;
    it.each([2, 3, 4, 5, 6])('centres the caption between the cards and %i players', (players) => {
      const g = roundGeometry({ ...phone, players });
      const cardsTop = g.railTop + rail.pad + (rail.slotHeight - rail.cardHeight) / 2;
      const cardsBottom = cardsTop + rail.cardHeight;
      const captionMiddle = g.captionTop + rail.captionHeight / 2;
      const above = captionMiddle - line / 2 - cardsBottom;
      const below = g.fixListTop - (captionMiddle + line / 2);
      expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
      expect(above).toBeGreaterThan(16);
      expect(g.railTop + rail.triangleTop).toBeGreaterThan(phone.headerBottom);
      expect(cardsTop).toBeGreaterThanOrEqual(g.blockTop);
    });
  });

  it.each([2, 3, 4, 5, 6])(
    'keeps the ball well clear of the header on the 13 mini (%i players)',
    (players) => {
      const g = roundGeometry({ ...mini, navTop: 698, players });
      expect(g.spotY - g.ballSize / 2 - mini.headerBottom).toBeGreaterThan(31);
    },
  );

  it('keeps the name and the line under it clear of the list on the 13 mini (6 players)', () => {
    const six = roundGeometry({ ...mini, players: 6 });
    expect(six.labelTop + 36 + 8 + 22).toBeLessThan(six.listTop);
  });

  it.each([2, 3, 4, 5, 6])(
    'keeps the ball off the header and the label off the list on a 375 × 667 phone (%i players)',
    (players) => {
      const g = roundGeometry({ ...se, players });
      const cueBottom = g.labelTop + 36 + 8 + 22;
      expect(g.spotY - g.ballSize / 2).toBeGreaterThanOrEqual(se.headerBottom + 8);
      expect(g.listTop).toBeGreaterThanOrEqual(cueBottom + 8);
      expect(g.rowHeight).toBeGreaterThanOrEqual(36);
    },
  );
});
