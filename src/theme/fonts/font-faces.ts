import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold';
import { HankenGrotesk_800ExtraBold } from '@expo-google-fonts/hanken-grotesk/800ExtraBold';
import { HankenGrotesk_900Black } from '@expo-google-fonts/hanken-grotesk/900Black';
import { Lexend_400Regular } from '@expo-google-fonts/lexend/400Regular';
import { Lexend_500Medium } from '@expo-google-fonts/lexend/500Medium';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { Unbounded_400Regular } from '@expo-google-fonts/unbounded/400Regular';
import { Unbounded_500Medium } from '@expo-google-fonts/unbounded/500Medium';
import { Unbounded_600SemiBold } from '@expo-google-fonts/unbounded/600SemiBold';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';

import type { LicensedFontAssets } from './licensed-fonts';

/**
 * Free font faces (OFL, from Google Fonts), keyed by the family name they are registered under.
 * Each weight is imported on its own so only the faces in use end up in the bundle.
 */
export const googleFontFaces = {
  Unbounded_400Regular,
  Unbounded_500Medium,
  Unbounded_600SemiBold,
  Unbounded_700Bold,
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_600SemiBold,
  Lexend_700Bold,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  HankenGrotesk_700Bold,
  HankenGrotesk_800ExtraBold,
  HankenGrotesk_900Black,
} as const;

export type GoogleFontFace = keyof typeof googleFontFaces;

/**
 * Licensed font faces (assets/fonts/licensed/, named after their file), each with the free face
 * that stands in when the file is not on this machine. The stand-ins follow the App walkthrough:
 * Fraunces for New Kansas, Hanken Grotesk for Area Normal, at the same nominal weight.
 */
export const licensedFontFaces = {
  'NewKansas-Medium': 'Fraunces_500Medium',
  'NewKansas-SemiBold': 'Fraunces_600SemiBold',
  'NewKansas-Bold': 'Fraunces_700Bold',
  'AreaNormal-Bold': 'HankenGrotesk_700Bold',
  'AreaNormal-Extrabold': 'HankenGrotesk_800ExtraBold',
  'AreaNormal-Black': 'HankenGrotesk_900Black',
  'AreaNormal-Extrablack': 'HankenGrotesk_900Black',
} as const satisfies Record<string, GoogleFontFace>;

export type LicensedFontFace = keyof typeof licensedFontFaces;

export type FontFace = GoogleFontFace | LicensedFontFace;

export interface ResolvedFontFace {
  /** The family name to register the file under and to use as `fontFamily`. */
  family: string;
  /** The bundled font file. */
  asset: number;
}

function isLicensedFontFace(face: FontFace): face is LicensedFontFace {
  return face in licensedFontFaces;
}

/** Picks the file for a face: the licensed file when it is linked, otherwise its free stand-in. */
export function resolveFontFace(face: FontFace, licensed: LicensedFontAssets): ResolvedFontFace {
  if (!isLicensedFontFace(face)) {
    return { family: face, asset: googleFontFaces[face] };
  }
  const asset = licensed[face];
  if (asset !== undefined) {
    return { family: face, asset };
  }
  const fallback = licensedFontFaces[face];
  return { family: fallback, asset: googleFontFaces[fallback] };
}

/**
 * Faces only the numbers on the ball use (Typeface.ballFace): drawn by Skia from the file, never
 * registered for text.
 */
export const ballOnlyFontFaces = { Unbounded_800ExtraBold } as const;

/** A face a ball's putt count or initial can be printed in. */
export type BallFontFace = FontFace | keyof typeof ballOnlyFontFaces;

function isBallOnlyFontFace(face: BallFontFace): face is keyof typeof ballOnlyFontFaces {
  return face in ballOnlyFontFaces;
}

/** Picks the file for a ball print's face, as resolveFontFace does for text. */
export function resolveBallFontFace(
  face: BallFontFace,
  licensed: LicensedFontAssets,
): ResolvedFontFace {
  if (isBallOnlyFontFace(face)) return { family: face, asset: ballOnlyFontFaces[face] };
  return resolveFontFace(face, licensed);
}
