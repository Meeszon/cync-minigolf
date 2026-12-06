import type { roundLayout } from '@/theme/tokens';

export interface RoundGeometry {
  /** The hole block, top to bottom, in screen points. */
  blockTop: number;
  blockBottom: number;
  /** The dial: centre, radius; the live spot (where the tee circle is). */
  cx: number;
  cy: number;
  radius: number;
  spotY: number;
  /** The balls' scale and diameter. */
  scale: number;
  ballSize: number;
  /** The top of the name under the live ball. */
  labelTop: number;
  /** The top of "Place your golf ball…". */
  waitTextTop: number;
  /** The list's bottom edge. */
  listBottom: number;
}

/**
 * Where everything on the round's screen goes (the walkthrough's Balanced layout): the room fewer
 * than six players leave is shared out in three, so the ball drops a third of it and the list
 * rises a third. On a phone shorter than the artboard (the 13 mini) the list keeps its place at
 * the bottom and the dial moves up two thirds of what is missing.
 */
export function roundGeometry(options: {
  width: number;
  height: number;
  /** Where the header row ends. */
  headerBottom: number;
  /** The nav's top. */
  navTop: number;
  players: number;
  layout: typeof roundLayout;
}): RoundGeometry {
  const { width, height, headerBottom, navTop, players, layout } = options;
  const n = Math.max(2, Math.min(6, players));
  const blockTop = headerBottom + layout.blockTop;
  const blockBottom = Math.min(height, navTop) - layout.blockBottom;
  const missing = Math.max(0, layout.artboardBlock - (blockBottom - blockTop));
  const share = Math.round(((6 - n) * layout.freeRoomPerPlayer) / 3);
  const origin = blockTop + layout.dialTop + share - Math.round((missing * 2) / 3);
  const scale = layout.ballScale[n] ?? 1;
  const spotY = origin + layout.spot;
  return {
    blockTop,
    blockBottom,
    cx: width / 2,
    cy: origin + layout.dialCentre,
    radius: layout.dialRadius,
    spotY,
    scale,
    ballSize: layout.ball * scale,
    labelTop:
      origin + Math.round(layout.labelTop - (1 - scale) * (layout.ball / 2)) + layout.labelNameGap,
    waitTextTop: Math.round(spotY + (layout.ball / 2) * scale + layout.waitTextGap),
    listBottom: blockBottom - share,
  };
}
