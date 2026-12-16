import type { TextStyle } from 'react-native';

import type { WebFontFace } from '@/venue/types';

import type { FontFace } from './font-faces';

interface FontMetrics {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  lineGap?: number;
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
const rubik: FontMetrics = { unitsPerEm: 1000, ascender: 935, descender: -250, capHeight: 700 };
const dmSerifDisplay: FontMetrics = {
  unitsPerEm: 1000,
  ascender: 1036,
  descender: -335,
  capHeight: 660,
};
const newKansas = (capHeight: number): FontMetrics => ({
  unitsPerEm: 1000,
  ascender: 964,
  descender: -264,
  capHeight,
});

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
  HankenGrotesk_400Regular: hanken,
  HankenGrotesk_500Medium: hanken,
  HankenGrotesk_600SemiBold: hanken,
  HankenGrotesk_700Bold: hanken,
  HankenGrotesk_800ExtraBold: hanken,
  HankenGrotesk_900Black: hanken,
  Rubik_500Medium: rubik,
  Rubik_600SemiBold: rubik,
  DMSerifDisplay_400Regular: dmSerifDisplay,
  'NewKansas-Medium': newKansas(709),
  'NewKansas-SemiBold': newKansas(712),
  'NewKansas-Bold': newKansas(716),
  'AreaNormal-Bold': area,
  'AreaNormal-Extrabold': area,
  'AreaNormal-Black': area,
  'AreaNormal-Extrablack': area,
};

const webFontMetrics: Record<string, FontMetrics> = {};

const webFaceKey = (family: string, weight: TextStyle['fontWeight']) => `${family} ${weight}`;

// Windows lays some kit fonts out on their win metrics rather than hhea.
export function setWebMetrics(
  { family, weight }: WebFontFace,
  measured: { ascender: number; descender: number; capHeight: number },
): void {
  const known = webFontMetrics[family];
  if (!known) return;
  const { unitsPerEm } = known;
  webFontMetrics[webFaceKey(family, `${weight}`)] = {
    ...known,
    ascender: Math.round(measured.ascender * unitsPerEm),
    descender: -Math.round(measured.descender * unitsPerEm),
    capHeight: Math.round(measured.capHeight * unitsPerEm),
  };
}

function metricsOf({ fontFamily, fontWeight }: TextStyle): FontMetrics | undefined {
  const first = fontFamily?.split(',')[0]?.trim();
  if (first === undefined) return undefined;
  return (
    (fontMetrics as Record<string, FontMetrics>)[first] ??
    webFontMetrics[webFaceKey(first, fontWeight)] ??
    webFontMetrics[first]
  );
}

export function capCentreOffset(metrics: FontMetrics): number {
  const { unitsPerEm, ascender, descender, capHeight } = metrics;
  return (-descender - ascender + capHeight) / 2 / unitsPerEm;
}

export function capCentreNudge({ fontFamily, fontWeight, fontSize = 14 }: TextStyle): number {
  const metrics = metricsOf({ fontFamily, fontWeight });
  return metrics ? Math.round(capCentreOffset(metrics) * fontSize * 100) / 100 : 0;
}

// iOS draws a Text only as tall as a box shorter than its font's line box, cutting the glyphs off.
export function lineBoxHeight({
  fontFamily,
  fontWeight,
  fontSize = 14,
}: TextStyle): number | undefined {
  const metrics = metricsOf({ fontFamily, fontWeight });
  if (!metrics) return undefined;
  const { unitsPerEm, ascender, descender, lineGap = 0 } = metrics;
  return Math.round(((ascender - descender + lineGap) / unitsPerEm) * fontSize * 100) / 100;
}

// No lineHeight: iOS then skips RN's centring offset. No letter-spacing: iOS adds it after the last letter.
export function centredGlyphStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, textTransform } = base;
  const offset = capCentreNudge({ fontFamily, fontWeight, fontSize });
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

// iOS adds letter-spacing after the last digit too; that space is made up for.
export function centredNumberStyle(base: TextStyle): TextStyle {
  const { fontFamily, fontSize = 14, fontWeight, letterSpacing = 0 } = base;
  const offset = capCentreNudge({ fontFamily, fontWeight, fontSize });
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
