/** Artboard points (390 × 844), tops measured from the header's bottom (98 on the artboard). */
export const PICK_COURSE = {
  titleTop: 32,
  textWidth: 300,
  carouselTop: 130,
  carouselHeight: 332,
  slot: 300,
  island: { inset: 25, top: 20, height: 292, origin: '50% 55%' },
  shadow: { y: 6, radius: 3, opacity: 0.22 },
  dotsTop: 478,
  dot: { height: 8, width: 8, wide: 22, gap: 8, off: 0.4 },
  tilesTop: 518,
  tile: {
    height: 72,
    gap: 10,
    radius: 20,
    fill: 'rgba(0,0,0,0.16)',
    labelOpacity: 0.7,
    lineGap: 4,
  },
  pip: { size: 11, border: 1.5, gap: 5 },
  /** Tiles to the button: 50 on the artboard, down to `minGap` before the islands give way. */
  ctaGap: 50,
  minGap: 24,
  motion: { islandDrift: 80, islandShrink: 0.5, islandFade: 0.4, textDrift: 28 },
} as const;

export interface PickCourseFrame {
  titleTop: number;
  carouselTop: number;
  carouselHeight: number;
  islandHeight: number;
  dotsTop: number;
  tilesTop: number;
}

/** Short phones (the 13 mini) close the gap above the button first, then shrink the islands. */
export function pickCourseFrame(headerBottom: number, buttonTop: number): PickCourseFrame {
  const L = PICK_COURSE;
  const room = buttonTop - headerBottom;
  const wanted = L.tilesTop + L.tile.height + L.ctaGap;
  const short = Math.max(0, wanted - room);
  const squeeze = Math.max(0, short - (L.ctaGap - L.minGap));
  return {
    titleTop: headerBottom + L.titleTop,
    carouselTop: headerBottom + L.carouselTop,
    carouselHeight: L.carouselHeight - squeeze,
    islandHeight: L.island.height - squeeze,
    dotsTop: headerBottom + L.dotsTop - squeeze,
    tilesTop: headerBottom + L.tilesTop - squeeze,
  };
}
