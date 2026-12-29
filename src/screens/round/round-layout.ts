import { fixLayout, type roundLayout } from '@/theme/layout';

export const connectionNote = {
  graceMs: 1500,
  top: 6,
} as const;

export const dialCircleGoneAfter = 72;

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
  rowHeight: number;
  listBottom: number;
  listTop: number;
  fixRowHeight: number;
  fixListTop: number;
  railTop: number;
  captionTop: number;
}

interface DialPlace {
  origin: number;
  scale: number;
  labelCut: number;
  rowHeight: number;
  listBottom: number;
}

function placeDial(options: {
  headerBottom: number;
  blockTop: number;
  blockBottom: number;
  n: number;
  layout: typeof roundLayout;
}): DialPlace {
  const { headerBottom, blockTop, blockBottom, n, layout } = options;
  const missing = Math.max(0, layout.artboardBlock - (blockBottom - blockTop));
  const share = Math.round(((6 - n) * layout.freeRoomPerPlayer) / 3);
  const scale = layout.ballScale[n] ?? 1;
  const listHeight =
    layout.boxPad * 2 +
    n * layout.rowHeight +
    (n - 1) * layout.rowGap +
    layout.headingGap +
    layout.headingHeight;
  const labelSpan =
    layout.labelTop +
    layout.labelNameGap +
    layout.labelHeight -
    layout.spot -
    layout.ball / 2 +
    scale * layout.ball;

  const origin = blockTop + layout.dialTop + share - Math.round((missing * 2) / 3);
  const listBottom = blockBottom - share;
  const ballTop = origin + layout.spot - (layout.ball * scale) / 2;
  const listGap = listBottom - listHeight - ballTop - labelSpan;
  const { snug, short } = layout;
  if (ballTop >= headerBottom + snug.headerGap && listGap >= snug.listGap) {
    return { origin, scale, labelCut: 0, rowHeight: layout.rowHeight, listBottom };
  }

  const squeeze = (limits: typeof snug | typeof short): DialPlace & { fits: boolean } => {
    const top = headerBottom + limits.headerGap;
    const over = labelSpan + limits.listGap + listHeight + share - (blockBottom - top);
    const bottom = Math.max(0, Math.min(share, share - over));
    const afterBottom = over - (share - bottom);
    const labelCut = Math.max(0, Math.min(limits.labelCut, afterBottom));
    const afterCut = afterBottom - labelCut;
    const fitScale = Math.max(limits.minBallScale, scale - Math.max(0, afterCut) / layout.ball);
    const afterScale = Math.max(0, afterCut - (scale - fitScale) * layout.ball);
    const rowHeight = layout.rowHeight - Math.ceil(afterScale / n);
    const spare = Math.max(0, -afterBottom);
    return {
      origin: Math.round(top + spare / 2 - layout.spot + (layout.ball * fitScale) / 2),
      scale: fitScale,
      labelCut,
      rowHeight: Math.max(limits.minRowHeight, rowHeight),
      listBottom: blockBottom - bottom,
      fits: rowHeight >= limits.minRowHeight,
    };
  };
  const snugPlace = squeeze(snug);
  return snugPlace.fits ? snugPlace : squeeze(short);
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
  const { origin, scale, labelCut, rowHeight, listBottom } = placeDial({
    headerBottom,
    blockTop,
    blockBottom,
    n,
    layout,
  });
  const spotY = origin + layout.spot;
  const topOf = (row: number) =>
    listBottom -
    (layout.boxPad * 2 + n * row + (n - 1) * layout.rowGap) -
    layout.headingGap -
    layout.headingHeight;
  const listTop = topOf(rowHeight);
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
      origin +
      Math.round(layout.labelTop - (1 - scale) * (layout.ball / 2)) +
      layout.labelNameGap -
      labelCut,
    rowHeight,
    listBottom,
    listTop,
    fixRowHeight,
    fixListTop,
    railTop,
    captionTop,
  };
}
