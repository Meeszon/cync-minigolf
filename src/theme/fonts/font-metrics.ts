import type { TextStyle } from 'react-native';

import type { FontFace } from './font-faces';

interface FontMetrics {
  unitsPerEm: number;
  /** hhea: the line box iOS lays a line out in. */
  ascender: number;
  descender: number;
  /** hhea; 0 unless given. Part of the line box when no lineHeight is set. */
  lineGap?: number;
  /** OS/2 sCapHeight. */
  capHeight: number;
}

const unbounded: FontMetrics = { unitsPerEm: 1000, ascender: 995, descender: -245, capHeight: 750 };
const lexend: FontMetrics = { unitsPerEm: 1000, ascender: 1000, descender: -250, capHeight: 700 };
const fraunces: FontMetrics = {
  unitsPerEm: 2000,
  ascender: 1956,
  descender: -510,
  capHeight: 1400,
};
const hanken: FontMetrics = { unitsPerEm: 1000, ascender: 1000, descender: -303, capHeight: 697 };
const area: FontMetrics = { unitsPerEm: 1000, ascender: 950, descender: -250, capHeight: 780 };
const libreFranklin: FontMetrics = {
  unitsPerEm: 1000,
  ascender: 966,
  descender: -246,
  capHeight: 742,
};
const besley: FontMetrics = { unitsPerEm: 2000, ascender: 2500, descender: -850, capHeight: 1500 };
// OPEN: Clarendon Wide licence. The kit serves the same font; Windows browsers alone set it on its
// taller win metrics (963 / 313).
const clarendonWide: FontMetrics = {
  unitsPerEm: 1000,
  ascender: 745,
  descender: -255,
  lineGap: 30,
  capHeight: 693,
};
const newKansas = (capHeight: number): FontMetrics => ({
  unitsPerEm: 1000,
  ascender: 964,
  descender: -264,
  capHeight,
});

/** From the font files' head, hhea and OS/2 tables. */
export const fontMetrics: Readonly<Record<FontFace, FontMetrics>> = {
  Unbounded_400Regular: unbounded,
  Unbounded_500Medium: unbounded,
  Unbounded_600SemiBold: unbounded,
  Unbounded_700Bold: unbounded,
  Lexend_400Regular: lexend,
  Lexend_500Medium: lexend,
  Lexend_600SemiBold: lexend,
  Lexend_700Bold: lexend,
  Fraunces_500Medium: fraunces,
  Fraunces_600SemiBold: fraunces,
  Fraunces_700Bold: fraunces,
  HankenGrotesk_700Bold: hanken,
  HankenGrotesk_800ExtraBold: hanken,
  HankenGrotesk_900Black: hanken,
  LibreFranklin_400Regular: libreFranklin,
  LibreFranklin_500Medium: libreFranklin,
  LibreFranklin_600SemiBold: libreFranklin,
  LibreFranklin_700Bold: libreFranklin,
  Besley_400Regular: besley,
  'NewKansas-Medium': newKansas(709),
  'NewKansas-SemiBold': newKansas(712),
  'NewKansas-Bold': newKansas(716),
  'AreaNormal-Bold': area,
  'AreaNormal-Extrabold': area,
  'AreaNormal-Black': area,
  'AreaNormal-Extrablack': area,
  'ClarendonWide-Regular': clarendonWide,
};

/** Web font kits' families (`Typeface.webFace`), by the face they are. */
const webFontMetrics: Record<string, FontMetrics> = {
  'clarendon-wide': clarendonWide,
};

/**
 * The line box a browser actually gives a kit's family, in em: Windows sets some fonts on their
 * win metrics rather than hhea, which moves their capitals.
 */
export function setWebLineBox(family: string, ascender: number, descender: number): void {
  const known = webFontMetrics[family];
  if (!known) return;
  const { unitsPerEm } = known;
  webFontMetrics[family] = {
    ...known,
    ascender: Math.round(ascender * unitsPerEm),
    descender: -Math.round(descender * unitsPerEm),
  };
}

/** Of the first family in a CSS list: the one drawn whenever a web font kit is in use. */
function metricsOf(family: string | undefined): FontMetrics | undefined {
  const first = family?.split(',')[0]?.trim();
  if (first === undefined) return undefined;
  return (fontMetrics as Record<string, FontMetrics>)[first] ?? webFontMetrics[first];
}

/** Em, down positive, from the line box's middle to a capital's ink centre. */
export function capCentreOffset(metrics: FontMetrics): number {
  const { unitsPerEm, ascender, descender, capHeight } = metrics;
  return (-descender - ascender + capHeight) / 2 / unitsPerEm;
}

/** Points down that put a capital's ink on its line box's middle; 0 for an unknown font. */
export function capCentreNudge({ fontFamily, fontSize = 14 }: TextStyle): number {
  const metrics = metricsOf(fontFamily);
  return metrics ? Math.round(capCentreOffset(metrics) * fontSize * 100) / 100 : 0;
}

/**
 * The font's own line box. A Text in a box shorter than this is measured and drawn only as tall
 * as the box on iOS, which cuts its glyphs off at the bottom; giving it this height keeps them.
 */
export function lineBoxHeight({ fontFamily, fontSize = 14 }: TextStyle): number | undefined {
  const metrics = metricsOf(fontFamily);
  if (!metrics) return undefined;
  const { unitsPerEm, ascender, descender, lineGap = 0 } = metrics;
  return Math.round(((ascender - descender + lineGap) / unitsPerEm) * fontSize * 100) / 100;
}

/**
 * Centres a lone capital in any font. No lineHeight: one under the font's own box makes iOS skip
 * RN's centring offset. No letter-spacing: iOS adds it after the last letter too.
 */
export function centredGlyphStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, textTransform } = base;
  const offset = capCentreNudge({ fontFamily, fontSize });
  return {
    fontFamily,
    fontSize,
    fontWeight,
    textTransform,
    letterSpacing: 0,
    textAlign: 'center',
    includeFontPadding: false,
    ...(offset !== 0 && { transform: [{ translateY: offset }] }),
  };
}

/**
 * Centres lining digits like centredGlyphStyle (their tops sit within 0.15 pt of the cap height in
 * every display face), keeping tracking and making up for the space iOS adds after the last digit.
 */
export function centredNumberStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, letterSpacing = 0 } = base;
  const offset = capCentreNudge({ fontFamily, fontSize });
  const trailing = Math.round((letterSpacing / 2) * 100) / 100;
  const transform = [
    ...(trailing !== 0 ? [{ translateX: trailing }] : []),
    ...(offset !== 0 ? [{ translateY: offset }] : []),
  ];
  return {
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing,
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    ...(transform.length > 0 && { transform }),
  };
}
