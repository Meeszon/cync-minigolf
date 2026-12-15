import { PICK_COURSE, islandGeometry, snapOffset } from './pick-course-layout';
import { islandLook } from './pick-course-view';

const { peek, gap } = PICK_COURSE.island;

/** The visible island's left and right edges on screen, course i at scroll position `pos`. */
function edges(width: number, areaHeight: number, i: number, pos: number) {
  const g = islandGeometry(width, areaHeight, 2);
  const { translateX, scale } = islandLook(i, pos, false, g.drift);
  const centre =
    g.left + snapOffset(i, g.slot) - snapOffset(pos, g.slot) + g.width / 2 + translateX;
  return [centre - (g.width * scale) / 2, centre + (g.width * scale) / 2];
}

describe('Pick your course islands', () => {
  it('fits the 13 mini by width: the island whole, centred, the image box around it', () => {
    const g = islandGeometry(375, 283, 2);
    expect(g.width).toBeCloseTo(375 - 2 * (peek + gap));
    expect(g.left).toBeCloseTo(32);
    expect(g.height).toBeCloseTo(222.8, 1);
    expect(g.art.width).toBeCloseTo(347.1, 1);
    expect(g.art.height).toBeLessThanOrEqual(283);
    expect(g.left + g.art.left).toBeGreaterThan(0);
    expect(g.slot).toBeCloseTo(323);
    expect(g.contentWidth).toBeCloseTo(375 + 323);
    expect(g.drift).toBeCloseTo(77.75);
  });

  it('fits a 430 pt phone by height, keeping the whole image box in the carousel', () => {
    const g = islandGeometry(430, 292, 2);
    expect(g.art.height).toBeCloseTo(292);
    expect(g.top + g.art.top).toBeCloseTo(PICK_COURSE.island.top);
    expect(g.width).toBeLessThan(430 - 2 * (peek + gap));
    expect(g.left).toBeCloseTo((430 - g.width) / 2);
  });

  it.each([
    [375, 283],
    [430, 292],
  ])('at %i pt, centres each course at its snap and lets the other peek in', (width, area) => {
    const [fernLeft, fernRight] = edges(width, area, 0, 0);
    const [slateLeft] = edges(width, area, 1, 0);
    expect((fernLeft + fernRight) / 2).toBeCloseTo(width / 2);
    expect(slateLeft).toBeCloseTo(width - peek);
    expect(slateLeft - fernRight).toBeGreaterThanOrEqual(gap - 0.01);

    const [, fernRightOnSlate] = edges(width, area, 0, 1);
    const [slateLeftOnSlate, slateRightOnSlate] = edges(width, area, 1, 1);
    expect((slateLeftOnSlate + slateRightOnSlate) / 2).toBeCloseTo(width / 2);
    expect(fernRightOnSlate).toBeCloseTo(peek);
  });

  it('keeps the islands apart half way', () => {
    const [, fernRight] = edges(375, 283, 0, 0.5);
    const [slateLeft] = edges(375, 283, 1, 0.5);
    expect(slateLeft).toBeGreaterThan(fernRight);
  });

  it('peeks the same under Reduce Motion, without drift or shrink', () => {
    const g = islandGeometry(375, 283, 2);
    expect(islandLook(1, 0, true, g.drift)).toMatchObject({ translateX: 0, scale: 1 });
    expect(g.left + g.slot - snapOffset(0, g.slot)).toBeCloseTo(375 - peek);
  });

  it('snaps course i to i slots', () => {
    expect(snapOffset(0, 323)).toBe(0);
    expect(snapOffset(1, 323)).toBe(323);
  });
});
