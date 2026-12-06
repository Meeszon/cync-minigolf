import { googleFontFile, licensedFontFile, readFontMetrics } from '../../../scripts/font-metrics';
import { googleFontFaces, licensedFontFaces } from './font-faces';
import { capCentreOffset, centredGlyphStyle, fontMetrics } from './font-metrics';

describe('fontMetrics', () => {
  it('covers every face the app can use', () => {
    expect(Object.keys(fontMetrics).sort()).toEqual(
      [...Object.keys(googleFontFaces), ...Object.keys(licensedFontFaces)].sort(),
    );
  });

  it.each(Object.keys(googleFontFaces))('matches the font file of %s', (face) => {
    const { lineGap, ...metrics } = readFontMetrics(googleFontFile(face));
    expect(lineGap).toBe(0);
    expect(fontMetrics[face as keyof typeof fontMetrics]).toEqual(metrics);
  });

  // The licensed files are not in the repo; checked where they are linked.
  it.each(Object.keys(licensedFontFaces))('matches the licensed font file of %s', (face) => {
    const file = licensedFontFile(face);
    if (file === null) return;
    const { lineGap, ...metrics } = readFontMetrics(file);
    expect(lineGap).toBe(0);
    expect(fontMetrics[face as keyof typeof fontMetrics]).toEqual(metrics);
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

  it('leaves an unknown font in its own line box', () => {
    const style = centredGlyphStyle({ fontFamily: 'System', fontSize: 12, lineHeight: 12 });
    expect(style.lineHeight).toBeUndefined();
    expect(style.transform).toBeUndefined();
  });
});
