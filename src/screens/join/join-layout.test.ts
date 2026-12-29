import { JOIN_LAYOUT, joinFrame } from './join-layout';

const BOX = 76;
const PAD = 280;
const NAV = 80;

const phones = [
  { name: '375 × 812 app', width: 375, height: 812, top: 50, bottom: 34 },
  { name: '375 × 812 web', width: 375, height: 812, top: 17, bottom: 16 },
  { name: '375 × 667 app', width: 375, height: 667, top: 20, bottom: 16 },
  { name: '375 × 667 web', width: 375, height: 667, top: 17, bottom: 16 },
  { name: '375 × 628 web', width: 375, height: 628, top: 17, bottom: 16 },
  { name: '360 × 640 web', width: 360, height: 640, top: 17, bottom: 16 },
  { name: '320 × 568 web', width: 320, height: 568, top: 17, bottom: 16 },
];

function on({ width, height, top, bottom }: (typeof phones)[number]) {
  const headerBottom = top + 51;
  const navTop = height - bottom - NAV;
  const padTop = height - bottom - PAD;
  const frame = joinFrame({
    width,
    height,
    headerBottom,
    navSpace: height - navTop,
    codeBoxHeight: BOX,
    errorGap: 16,
    padTop,
  });
  return { frame, headerBottom, navTop, padTop };
}

describe('joinFrame', () => {
  it('keeps the code boxes clear of the nav on a 375 × 667 phone', () => {
    const { frame, headerBottom, navTop } = on(phones[2]);
    expect(frame.windowTop).toBeGreaterThanOrEqual(headerBottom + 16);
    expect(frame.boxesTop + BOX).toBeLessThanOrEqual(navTop - 12);
  });

  it.each(phones)('keeps the scan message clear of the boxes and the nav ($name)', (phone) => {
    const { frame, navTop } = on(phone);
    const bottom = frame.errorTop.scan + JOIN_LAYOUT.errorHeight;
    const clear = frame.errorOnLine
      ? { from: frame.lineTop, to: frame.boxesTop }
      : { from: frame.boxesTop + BOX, to: navTop };
    expect(frame.errorTop.scan).toBeGreaterThanOrEqual(clear.from);
    expect(bottom).toBeLessThanOrEqual(clear.to);
  });

  it('takes the scan line’s place only where the message has no room under the boxes', () => {
    expect(phones.map((phone) => on(phone).frame.errorOnLine)).toEqual([
      false,
      false,
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  it.each(phones)('keeps Try again clear of the number pad while typing ($name)', (phone) => {
    const { frame, headerBottom, padTop } = on(phone);
    const lineTop = frame.lineTop + frame.lineShift;
    const boxesTop = frame.boxesTop + frame.boxesShift;
    const retryTop = frame.errorTop.code + JOIN_LAYOUT.errorHeight;
    expect(lineTop).toBeGreaterThan(headerBottom);
    expect(boxesTop).toBeGreaterThan(lineTop + JOIN_LAYOUT.typing.line);
    expect(frame.errorTop.code).toBeGreaterThan(boxesTop + BOX);
    expect(frame.retryHeight).toBeGreaterThanOrEqual(44);
    expect(retryTop + frame.retryHeight).toBeLessThanOrEqual(padTop);
  });

  it.each(phones.slice(0, 4))('leaves the typing design as drawn ($name)', (phone) => {
    const { frame, headerBottom } = on(phone);
    expect(frame.lineTop + frame.lineShift).toBeCloseTo(headerBottom + 58);
    expect(frame.boxesTop + frame.boxesShift).toBeCloseTo(headerBottom + 108);
    expect(frame.errorTop.code).toBeCloseTo(headerBottom + 204);
    expect(frame.retryHeight).toBe(48);
  });
});
