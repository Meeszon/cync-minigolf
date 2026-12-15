import { fixLayout, type roundLayout } from '@/theme/layout';

/** "Reconnecting…" under the header. */
export const connectionNote = {
  /** A drop shorter than this shows nothing. */
  graceMs: 1500,
  /** From the header's bottom. */
  top: 6,
} as const;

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
  /** listTop is the heading row's top. */
  listBottom: number;
  listTop: number;
  /** A list row while fixing. */
  fixRowHeight: number;
  /** The list's top (its heading's) with the fixing rows. */
  fixListTop: number;
  /** Fix a score's rail (its padding included) and its caption's box. */
  railTop: number;
  captionTop: number;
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
  fix?: Pick<typeof fixLayout, 'introGap' | 'rowHeight' | 'rail'>;
}): RoundGeometry {
  const { width, height, headerBottom, navTop, players, layout, fix = fixLayout } = options;
  const n = Math.max(2, Math.min(6, players));
  const blockTop = headerBottom + layout.blockTop;
  const blockBottom = Math.min(height, navTop) - layout.blockBottom;
  const missing = Math.max(0, layout.artboardBlock - (blockBottom - blockTop));
  const share = Math.round(((6 - n) * layout.freeRoomPerPlayer) / 3);
  const origin = blockTop + layout.dialTop + share - Math.round((missing * 2) / 3);
  const scale = layout.ballScale[n] ?? 1;
  const spotY = origin + layout.spot;
  const listBottom = blockBottom - share;
  const topOf = (row: number) =>
    listBottom -
    (layout.boxPad * 2 + n * row + (n - 1) * layout.rowGap) -
    layout.headingGap -
    layout.headingHeight;
  const listTop = topOf(layout.rowHeight);
  // The rail may lose its padding to the rows, never its cards or caption.
  const { rail } = fix;
  const railNeeds = rail.pad + rail.slotHeight + rail.captionHeight;
  const spare = listTop - fix.introGap - blockTop - railNeeds;
  const grow = Math.max(0, Math.min(fix.rowHeight - layout.rowHeight, Math.floor(spare / n)));
  const fixRowHeight = layout.rowHeight + grow;
  const fixListTop = topOf(fixRowHeight);
  // The cards stay where rail and caption would centre together; the caption goes halfway between
  // them and the list, as that gap changes with the player count.
  const railHeight = rail.pad * 2 + rail.slotHeight;
  const band = fixListTop - fix.introGap - blockTop;
  const railTop = Math.round(blockTop + (band - railHeight - rail.captionHeight) / 2);
  const cardsBottom = railTop + rail.pad + (rail.slotHeight + rail.cardHeight) / 2;
  const captionTop = Math.round((cardsBottom + fixListTop - rail.captionHeight) / 2);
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
    listBottom,
    listTop,
    fixRowHeight,
    fixListTop,
    railTop,
    captionTop,
  };
}
