/** Artboard points (390 × 844), tops measured from the header's bottom (98 on the artboard). */
export const PICK_COURSE = {
  titleTop: 32,
  textWidth: 300,
  carouselTop: 130,
  carouselHeight: 332,
  /** The side island shows `peek` at the screen's edge, `gap` clear of the centred one. */
  island: { top: 20, height: 292, peek: 20, gap: 12 },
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
  motion: { islandShrink: 0.5, islandFade: 0.4, textDrift: 28 },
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

/** Both cutouts' 500 × 364 box; the island fills `island`, the rest is margin and Slate's baked shadow. */
export const ISLAND_ART = {
  width: 500,
  height: 364,
  island: { x: 2, y: 3, width: 448, height: 321 },
};

export interface IslandGeometry {
  /** Scroll distance between courses: course i is centred at offset i × slot. */
  slot: number;
  contentWidth: number;
  /** The visible island (not the image box), centred in its slot. */
  width: number;
  height: number;
  left: number;
  top: number;
  /** The image box, relative to the visible island. */
  art: { left: number; top: number; width: number; height: number };
  /** How far a side island moves in as it shrinks, so its near edge holds still. */
  drift: number;
}

/** The centred island as big as fits whole; its neighbour peeks in from the edge. */
export function islandGeometry(
  screenWidth: number,
  areaHeight: number,
  count: number,
): IslandGeometry {
  const { top, peek, gap } = PICK_COURSE.island;
  const { island } = ISLAND_ART;
  const k = Math.min(
    (screenWidth - 2 * (peek + gap)) / island.width,
    areaHeight / ISLAND_ART.height,
  );
  const width = island.width * k;
  const artHeight = ISLAND_ART.height * k;
  const slot = (screenWidth + width) / 2 - peek;
  return {
    slot,
    contentWidth: screenWidth + (count - 1) * slot,
    width,
    height: island.height * k,
    left: (screenWidth - width) / 2,
    top: top + (areaHeight - artHeight) / 2 + island.y * k,
    art: {
      left: -island.x * k,
      top: -island.y * k,
      width: ISLAND_ART.width * k,
      height: artHeight,
    },
    drift: (PICK_COURSE.motion.islandShrink * width) / 2,
  };
}

export function snapOffset(i: number, slot: number) {
  return i * slot;
}
