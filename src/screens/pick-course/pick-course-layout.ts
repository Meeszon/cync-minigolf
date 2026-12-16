export const PICK_COURSE = {
  titleTop: 32,
  textWidth: 300,
  carouselTop: 130,
  carouselHeight: 332,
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

const ISLAND_ART = {
  width: 500,
  height: 364,
  island: { x: 2, y: 3, width: 448, height: 321 },
};

export interface IslandGeometry {
  slot: number;
  contentWidth: number;
  width: number;
  height: number;
  left: number;
  top: number;
  art: { left: number; top: number; width: number; height: number };
  drift: number;
}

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
