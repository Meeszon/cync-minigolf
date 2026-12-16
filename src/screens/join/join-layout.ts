export const JOIN_LAYOUT = {
  aboveShare: 0.45,
  minUnderHeader: 32,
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
  const windowSize = Math.min(L.windowMax, width - L.windowMargin);
  const stack = windowSize + L.lineAbove + L.lineHeight + L.lineBelow + codeBoxHeight;
  const free = height - navSpace - headerBottom - stack;
  const windowTop = headerBottom + Math.max(L.minUnderHeader, free * L.aboveShare);
  const lineTop = windowTop + windowSize + L.lineAbove;
  const boxesTop = lineTop + L.lineHeight + L.lineBelow;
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
