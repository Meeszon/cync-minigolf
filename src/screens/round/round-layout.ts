import { fixLayout, type roundLayout } from '@/theme/layout';

export const connectionNote = {
  graceMs: 1500,
  top: 6,
} as const;

export interface RoundGeometry {
  blockTop: number;
  blockBottom: number;
  cx: number;
  cy: number;
  radius: number;
  spotY: number;
  scale: number;
  ballSize: number;
  labelTop: number;
  listBottom: number;
  listTop: number;
  fixRowHeight: number;
  fixListTop: number;
  railTop: number;
  captionTop: number;
}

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
  const { rail } = fix;
  const railNeeds = rail.pad + rail.slotHeight + rail.captionHeight;
  const spare = listTop - fix.introGap - blockTop - railNeeds;
  const grow = Math.max(0, Math.min(fix.rowHeight - layout.rowHeight, Math.floor(spare / n)));
  const fixRowHeight = layout.rowHeight + grow;
  const fixListTop = topOf(fixRowHeight);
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
