import { nameSpot, seatLayout } from './seat-layout';

// The artboard: 390 wide, the band between the heading and the button is y 216 to 710.
const artboard = { width: 390, top: 216, bottom: 710 };

describe('seatLayout', () => {
  it('lays 4 balls out 2 by 2, as on the artboard', () => {
    const spots = seatLayout(4, artboard);
    expect(spots.map((s) => s.x)).toEqual([121, 269, 121, 269]);
    expect(spots[0].size).toBe(96);
    expect(spots[2].y - spots[0].y).toBe(96 + 18 + 40 + 32);
    // Centred in the band.
    const top = spots[0].y - 48;
    const bottom = spots[2].y + 48 + 18 + 40;
    expect((top + bottom) / 2).toBeCloseTo(463);
  });

  it('puts 3 in a row and 5 as 3 over 2', () => {
    expect(seatLayout(3, artboard).map((s) => s.x)).toEqual([83, 195, 307]);
    const five = seatLayout(5, artboard);
    expect(five.map((s) => s.x)).toEqual([81, 195, 309, 138, 252]);
    expect(five.every((s) => s.size === 80 && s.labelGap === 14)).toBe(true);
  });

  it('keeps to 2 to 6 balls', () => {
    expect(seatLayout(1, artboard)).toHaveLength(2);
    expect(seatLayout(9, artboard)).toHaveLength(6);
  });

  it('fits 6 balls across the 13 mini', () => {
    const spots = seatLayout(6, { width: 375, top: 219, bottom: 678 });
    for (const s of spots) {
      expect(s.x - s.colW / 2).toBeGreaterThanOrEqual(0);
      expect(s.x + s.colW / 2).toBeLessThanOrEqual(375);
      expect(s.y - s.size / 2).toBeGreaterThanOrEqual(219);
    }
  });
});

describe('nameSpot', () => {
  it('is the artboard’s 136 ball at y 232 under a header that ends at 98', () => {
    expect(nameSpot(390, 98)).toEqual({ x: 195, y: 232, size: 136 });
  });
});
