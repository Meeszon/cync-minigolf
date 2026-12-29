import { columnAt, columnStarts, scrollToShow, segmentColumns } from './segment-columns';

describe('segmentColumns', () => {
  it('keeps equal columns while every label fits', () => {
    expect(segmentColumns([50, 60, 88], 300)).toEqual({ widths: [100, 100, 100], scrolls: false });
  });

  it('sizes the columns to their labels when one does not fit, still filling the row', () => {
    const { widths, scrolls } = segmentColumns([50, 50, 95], 300);
    expect(widths.map(Math.round)).toEqual([85, 85, 130]);
    expect(scrolls).toBe(false);
  });

  it('scrolls once they do not fit together, with room for a next tab beside the longest', () => {
    expect(segmentColumns([50, 400, 50], 300)).toEqual({ widths: [82, 240, 82], scrolls: true });
  });
});

it('finds the thumb between two columns, and never past the ends', () => {
  const starts = columnStarts([80, 240, 80]);
  expect(starts).toEqual([0, 80, 320]);
  expect([-1, 0, 0.5, 2, 3].map((at) => columnAt(starts, at))).toEqual([0, 0, 40, 320, 320]);
});

it('scrolls only as far as a tab needs to show', () => {
  const show = (x: number, start: number) => scrollToShow(x, { start, width: 80 }, 300, 40);
  expect(show(50, 150)).toBe(50);
  expect(show(0, 250)).toBe(70);
  expect(show(200, 100)).toBe(60);
  expect(show(200, 0)).toBe(0);
});
