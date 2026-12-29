import { seatLayout } from './seat-layout';

const artboard = { width: 390, top: 216, bottom: 710 };

describe('seatLayout', () => {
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

  it.each([2, 3, 4, 5, 6])('keeps %i balls and their names on a 320 wide screen', (count) => {
    for (const s of seatLayout(count, { width: 320, top: 222, bottom: 469 })) {
      expect(s.x - s.colW / 2).toBeGreaterThanOrEqual(7.99);
      expect(s.x + s.colW / 2).toBeLessThanOrEqual(312.01);
      expect(s.size).toBeLessThanOrEqual(s.colW);
    }
  });

  it.each([2, 3, 4, 5, 6])(
    'keeps %i balls between a two-line title and the button in a short phone browser',
    (count) => {
      const area = { width: 375, top: 222, bottom: 529 };
      for (const s of seatLayout(count, area)) {
        expect(s.y - s.size / 2).toBeGreaterThanOrEqual(area.top + 10);
        expect(s.y + s.size / 2 + s.labelGap + 18).toBeLessThanOrEqual(area.bottom);
      }
    },
  );
});
