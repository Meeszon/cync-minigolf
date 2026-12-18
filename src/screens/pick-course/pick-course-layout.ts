export const PICK_COURSE = {
  titleTop: 32,
  textWidth: 300,
  carouselTop: 130,
  carouselHeight: 332,
  island: { top: 20, height: 292, scale: 0.9, peek: 20, gap: 12 },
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

const ISLAND_ART = { width: 824, height: 900 };

export interface IslandGeometry {
  slot: number;
  contentWidth: number;
  width: number;
  height: number;
  left: number;
  top: number;
  drift: number;
}

export function islandGeometry(
  screenWidth: number,
  areaHeight: number,
  count: number,
): IslandGeometry {
  const { top, scale, peek, gap } = PICK_COURSE.island;
  const k =
    scale *
    Math.min((screenWidth - 2 * (peek + gap)) / ISLAND_ART.width, areaHeight / ISLAND_ART.height);
  const width = ISLAND_ART.width * k;
  const height = ISLAND_ART.height * k;
  const slot = (screenWidth + width) / 2 - peek;
  return {
    slot,
    contentWidth: screenWidth + (count - 1) * slot,
    width,
    height,
    left: (screenWidth - width) / 2,
    top: top + (areaHeight - height) / 2,
    drift: (PICK_COURSE.motion.islandShrink * width) / 2,
  };
}

export function snapOffset(i: number, slot: number) {
  return i * slot;
}
