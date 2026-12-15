/** Artboard points, measured from the header and the window. */
export const JOIN_LAYOUT = {
  /** The share of the free space above the stack: a touch over the middle reads as centred. */
  aboveShare: 0.45,
  minUnderHeader: 32,
  windowMax: 318,
  windowMargin: 72,
  lineAbove: 30,
  lineHeight: 44,
  lineBelow: 34,
  /** Where the line and the boxes travel to while typing, from the header's bottom. */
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
  /** The error line's top while scanning and while typing. */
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

/** The window, its line and the boxes centre as one stack between the header and the nav. */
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
