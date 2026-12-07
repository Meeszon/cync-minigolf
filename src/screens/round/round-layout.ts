import type { fixLayout, roundLayout } from '@/theme/layout';

export interface RoundGeometry {
  blockTop: number;
  blockBottom: number;
  /** The live spot is where the tee circle is. */
  cx: number;
  cy: number;
  radius: number;
  spotY: number;
  scale: number;
  ballSize: number;
  /** The top of the name under the live ball. */
  labelTop: number;
  waitTextTop: number;
  /** listTop is the heading row's top. */
  listBottom: number;
  listTop: number;
  /** Fix a score's intro is centred in this band. */
  introTop: number;
  introBottom: number;
}

/**
 * The room fewer than six players leave is shared out in three; on a shorter phone the dial moves
 * up two thirds of what is missing (docs/screens/in-round.md).
 */
export function roundGeometry(options: {
  width: number;
  height: number;
  headerBottom: number;
  navTop: number;
  players: number;
  layout: typeof roundLayout;
  fix?: Pick<typeof fixLayout, 'introGap'>;
}): RoundGeometry {
  const { width, height, headerBottom, navTop, players, layout, fix = { introGap: 24 } } = options;
  const n = Math.max(2, Math.min(6, players));
  const blockTop = headerBottom + layout.blockTop;
  const blockBottom = Math.min(height, navTop) - layout.blockBottom;
  const missing = Math.max(0, layout.artboardBlock - (blockBottom - blockTop));
  const share = Math.round(((6 - n) * layout.freeRoomPerPlayer) / 3);
  const origin = blockTop + layout.dialTop + share - Math.round((missing * 2) / 3);
  const scale = layout.ballScale[n] ?? 1;
  const spotY = origin + layout.spot;
  const listBottom = blockBottom - share;
  const box = layout.boxPad * 2 + n * layout.rowHeight + (n - 1) * layout.rowGap;
  const listTop = listBottom - box - layout.headingGap - layout.headingHeight;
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
    listBottom,
    listTop,
    introTop: blockTop,
    introBottom: listTop - fix.introGap,
  };
}
