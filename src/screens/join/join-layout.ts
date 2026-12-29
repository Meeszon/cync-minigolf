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
  lineSide: 40,
  narrow: { below: 360, lineSide: 24 },
  errorHeight: 40,
  maxFontScale: { line: 1.05, error: 1.1 },
  typing: {
    line: 22,
    aboveLine: { full: 58, least: 6 },
    aboveBoxes: { full: 28, least: 8 },
    aboveError: { full: 20, least: 8 },
    retry: { full: 48, least: 44 },
    abovePad: 8,
  },
} as const;

export interface JoinFrame {
  windowSize: number;
  windowTop: number;
  lineTop: number;
  boxesTop: number;
  lineShift: number;
  boxesShift: number;
  errorTop: { scan: number; code: number };
  errorOnLine: boolean;
  lineSide: number;
  retryHeight: number;
}

interface JoinFrameInput {
  width: number;
  height: number;
  headerBottom: number;
  navSpace: number;
  codeBoxHeight: number;
  errorGap: number;
  padTop: number;
}

interface TypingFrame {
  lineTop: number;
  boxesTop: number;
  errorTop: number;
  retryHeight: number;
}

function typingFrame(headerBottom: number, padTop: number, codeBoxHeight: number): TypingFrame {
  const T = JOIN_LAYOUT.typing;
  const wanted =
    T.aboveLine.full +
    T.line +
    T.aboveBoxes.full +
    codeBoxHeight +
    T.aboveError.full +
    JOIN_LAYOUT.errorHeight +
    T.retry.full +
    T.abovePad;
  let over = Math.max(0, wanted - (padTop - headerBottom));
  const give = (most: number) => {
    const cut = Math.min(over, most);
    over -= cut;
    return cut;
  };
  const aboveError = T.aboveError.full - give(T.aboveError.full - T.aboveError.least);
  const retryHeight = T.retry.full - give(T.retry.full - T.retry.least);
  const lineSlack = T.aboveLine.full - T.aboveLine.least;
  const boxesSlack = T.aboveBoxes.full - T.aboveBoxes.least;
  const cut = give(lineSlack + boxesSlack) / (lineSlack + boxesSlack);
  const lineTop = headerBottom + T.aboveLine.full - lineSlack * cut;
  const boxesTop = lineTop + T.line + T.aboveBoxes.full - boxesSlack * cut;
  return { lineTop, boxesTop, errorTop: boxesTop + codeBoxHeight + aboveError, retryHeight };
}

export function joinFrame({
  width,
  height,
  headerBottom,
  navSpace,
  codeBoxHeight,
  errorGap,
  padTop,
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
  const errorOnLine = height - navSpace - boxesTop - codeBoxHeight < errorGap + L.errorHeight;
  const typing = typingFrame(headerBottom, padTop, codeBoxHeight);
  return {
    windowSize,
    windowTop,
    lineTop,
    boxesTop,
    lineShift: typing.lineTop - lineTop,
    boxesShift: typing.boxesTop - boxesTop,
    errorTop: {
      scan: errorOnLine
        ? lineTop + (L.lineHeight - L.errorHeight) / 2
        : boxesTop + codeBoxHeight + errorGap,
      code: typing.errorTop,
    },
    errorOnLine,
    lineSide: width < L.narrow.below ? L.narrow.lineSide : L.lineSide,
    retryHeight: typing.retryHeight,
  };
}
