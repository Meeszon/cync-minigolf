import { googleFontFile, licensedFontFile, readFontMetrics } from '../../../scripts/font-metrics';
import { googleFontFaces, licensedFontFaces } from './font-faces';
import {
  capCentreOffset,
  centredGlyphStyle,
  centredNumberStyle,
  fontMetrics,
  lineBoxHeight,
} from './font-metrics';

describe('fontMetrics', () => {
  it('covers every face the app can use', () => {
    expect(Object.keys(fontMetrics).sort()).toEqual(
      [...Object.keys(googleFontFaces), ...Object.keys(licensedFontFaces)].sort(),
    );
  });

  it('matches the font files', () => {
    // The licensed files are not in the repo; checked where they are linked.
    const files = [
      ...Object.keys(googleFontFaces).map((face) => [face, googleFontFile(face)] as const),
      ...Object.keys(licensedFontFaces).map((face) => [face, licensedFontFile(face)] as const),
    ].filter((entry): entry is readonly [string, string] => entry[1] !== null);
    const read = Object.fromEntries(files.map(([face, file]) => [face, readFontMetrics(file)]));
    const expected = Object.fromEntries(
      files.map(([face]) => [
        face,
        { lineGap: 0, ...fontMetrics[face as keyof typeof fontMetrics] },
      ]),
    );
    expect(read).toEqual(expected);
  });
});

describe('centredGlyphStyle', () => {
  it('needs no nudge in Unbounded, whose capitals sit mid-line', () => {
    expect(capCentreOffset(fontMetrics.Unbounded_700Bold)).toBe(0);
    const style = centredGlyphStyle({
      fontFamily: 'Unbounded_700Bold',
      fontSize: 12,
      lineHeight: 12,
      letterSpacing: 0.4,
    });
    expect(style).toEqual(
      expect.objectContaining({ fontFamily: 'Unbounded_700Bold', fontSize: 12, letterSpacing: 0 }),
    );
    expect(style.lineHeight).toBeUndefined();
    expect(style.transform).toBeUndefined();
  });

  it('moves the capital onto the line box centre in other faces', () => {
    expect(centredGlyphStyle({ fontFamily: 'NewKansas-Bold', fontSize: 12 }).transform).toEqual([
      { translateY: 0.1 },
    ]);
    expect(centredGlyphStyle({ fontFamily: 'Fraunces_700Bold', fontSize: 12 }).transform).toEqual([
      { translateY: -0.14 },
    ]);
  });

  it('takes the first family of a web font list', () => {
    const kit = centredGlyphStyle({
      fontFamily: 'clarendon-wide, Besley_400Regular',
      fontSize: 20,
    });
    const file = centredGlyphStyle({ fontFamily: 'ClarendonWide-Regular', fontSize: 20 });
    expect(kit.transform).toEqual(file.transform);
  });

  it('leaves an unknown font in its own line box', () => {
    const style = centredGlyphStyle({ fontFamily: 'System', fontSize: 12, lineHeight: 12 });
    expect(style.lineHeight).toBeUndefined();
    expect(style.transform).toBeUndefined();
  });
});

describe('centredNumberStyle', () => {
  it('drops the line height and keeps the tracking (the nav ring, 20/20 in Unbounded)', () => {
    const style = centredNumberStyle({
      fontFamily: 'Unbounded_500Medium',
      fontSize: 20,
      lineHeight: 20,
      letterSpacing: -0.5,
    });
    expect(style.lineHeight).toBeUndefined();
    expect(style.letterSpacing).toBe(-0.5);
    // Unbounded's digits sit mid-line; only the space after the last digit is made up for.
    expect(style.transform).toEqual([{ translateX: -0.25 }]);
  });

  it('moves the digits onto the centre in Tap Ins’ faces, and makes up for their tracking', () => {
    expect(
      centredNumberStyle({ fontFamily: 'NewKansas-Medium', fontSize: 20, letterSpacing: 0.7 })
        .transform,
    ).toEqual([{ translateX: 0.35 }, { translateY: 0.09 }]);
    expect(
      centredNumberStyle({ fontFamily: 'Fraunces_500Medium', fontSize: 20, letterSpacing: 0.7 })
        .transform,
    ).toEqual([{ translateX: 0.35 }, { translateY: -0.23 }]);
  });
});

describe('lineBoxHeight', () => {
  it("is the font file's ascender to descender, taller than a line-height 1 number", () => {
    expect(lineBoxHeight({ fontFamily: 'Unbounded_700Bold', fontSize: 30 })).toBe(37.2);
    expect(lineBoxHeight({ fontFamily: 'Fraunces_700Bold', fontSize: 30 })).toBe(36.99);
  });

  it('leaves an unknown font to measure itself', () => {
    expect(lineBoxHeight({ fontFamily: 'System', fontSize: 30 })).toBeUndefined();
  });
});
