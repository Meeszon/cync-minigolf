export const JOIN_LAYOUT = {
  aboveShare: 0.45,
  minUnderHeader: 32,
  minAboveNav: 24,
  shortGapCut: 0.5,
  windowMax: 318,
  windowMargin: 72,
  lineAbove: 30,
  lineHeight: 44,
  lineBelow: 34,
  typingLineTop: 58,
  typingBoxesTop: 108,
  typingErrorTop: 204,
} as const;

export interface JoinFrame {
  windowSize: number;
  windowTop: number;
  lineTop: number;
  boxesTop: number;
  lineShift: number;
  boxesShift: number;
  errorTop: { scan: number; code: number };
}

interface JoinFrameInput {
  width: number;
  height: number;
  headerBottom: number;
  navSpace: number;
  codeBoxHeight: number;
  errorGap: number;
}

export function joinFrame({
  width,
  height,
  headerBottom,
  navSpace,
  codeBoxHeight,
  errorGap,
}: JoinFrameInput): JoinFrame {
  const L = JOIN_LAYOUT;
  const room = height - navSpace - headerBottom;
  const gaps = L.minUnderHeader + L.lineAbove + L.lineBelow + L.minAboveNav;
  const fullWindow = Math.min(L.windowMax, width - L.windowMargin);
  const over = Math.max(0, fullWindow + L.lineHeight + codeBoxHeight + gaps - room);
  const cut = Math.min(L.shortGapCut, over / gaps);
  const keep = 1 - cut;
  const windowSize = fullWindow - Math.max(0, over - gaps * cut);
  const lineAbove = L.lineAbove * keep;
  const lineBelow = L.lineBelow * keep;
  const stack = windowSize + lineAbove + L.lineHeight + lineBelow + codeBoxHeight;
  const free = room - stack;
  const windowTop = headerBottom + Math.max(L.minUnderHeader * keep, free * L.aboveShare);
  const lineTop = windowTop + windowSize + lineAbove;
  const boxesTop = lineTop + L.lineHeight + lineBelow;
  return {
    windowSize,
    windowTop,
    lineTop,
    boxesTop,
    lineShift: headerBottom + L.typingLineTop - lineTop,
    boxesShift: headerBottom + L.typingBoxesTop - boxesTop,
    errorTop: {
      scan: boxesTop + codeBoxHeight + errorGap,
      code: headerBottom + L.typingErrorTop,
    },
  };
}
