import { Besley_400Regular } from '@expo-google-fonts/besley/400Regular';
import { Besley_700Bold } from '@expo-google-fonts/besley/700Bold';
import { Fraunces_500Medium } from '@expo-google-fonts/fraunces/500Medium';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold';
import { HankenGrotesk_800ExtraBold } from '@expo-google-fonts/hanken-grotesk/800ExtraBold';
import { HankenGrotesk_900Black } from '@expo-google-fonts/hanken-grotesk/900Black';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { LibreFranklin_700Bold } from '@expo-google-fonts/libre-franklin/700Bold';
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

/** Each weight is imported on its own so only the faces in use end up in the bundle. */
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
  LibreFranklin_400Regular,
  LibreFranklin_500Medium,
  LibreFranklin_600SemiBold,
  LibreFranklin_700Bold,
  Besley_400Regular,
  Besley_700Bold,
} as const;

type GoogleFontFace = keyof typeof googleFontFaces;

/** Licensed faces, each with the free stand-in used when the file is not on this machine. */
export const licensedFontFaces = {
  'NewKansas-Medium': 'Fraunces_500Medium',
  'NewKansas-SemiBold': 'Fraunces_600SemiBold',
  'NewKansas-Bold': 'Fraunces_700Bold',
  'AreaNormal-Bold': 'HankenGrotesk_700Bold',
  'AreaNormal-Extrabold': 'HankenGrotesk_800ExtraBold',
  'AreaNormal-Black': 'HankenGrotesk_900Black',
  'AreaNormal-Extrablack': 'HankenGrotesk_900Black',
  'ClarendonWide-Regular': 'Besley_400Regular',
  'ClarendonWide-Bold': 'Besley_700Bold',
} as const satisfies Record<string, GoogleFontFace>;

type LicensedFontFace = keyof typeof licensedFontFaces;

/** A family's own lighter file beats the stand-in, so one family never mixes in another. */
const lighterLicensedFace: Partial<Record<LicensedFontFace, LicensedFontFace>> = {
  'ClarendonWide-Bold': 'ClarendonWide-Regular',
};

export type FontFace = GoogleFontFace | LicensedFontFace;

export interface ResolvedFontFace {
  /** Registered under this and used as `fontFamily`. */
  family: string;
  asset: number;
}

function isLicensedFontFace(face: FontFace): face is LicensedFontFace {
  return face in licensedFontFaces;
}

export function resolveFontFace(face: FontFace, licensed: LicensedFontAssets): ResolvedFontFace {
  if (!isLicensedFontFace(face)) {
    return { family: face, asset: googleFontFaces[face] };
  }
  const asset = licensed[face];
  if (asset !== undefined) {
    return { family: face, asset };
  }
  const lighter = lighterLicensedFace[face];
  const lighterAsset = lighter === undefined ? undefined : licensed[lighter];
  if (lighter !== undefined && lighterAsset !== undefined) {
    return { family: lighter, asset: lighterAsset };
  }
  const fallback = licensedFontFaces[face];
  return { family: fallback, asset: googleFontFaces[fallback] };
}

/** Drawn by Skia from the file for the ball print, never registered for text. */
const ballOnlyFontFaces = { Unbounded_800ExtraBold } as const;

export type BallFontFace = FontFace | keyof typeof ballOnlyFontFaces;

function isBallOnlyFontFace(face: BallFontFace): face is keyof typeof ballOnlyFontFaces {
  return face in ballOnlyFontFaces;
}

export function resolveBallFontFace(
  face: BallFontFace,
  licensed: LicensedFontAssets,
): ResolvedFontFace {
  if (isBallOnlyFontFace(face)) return { family: face, asset: ballOnlyFontFaces[face] };
  return resolveFontFace(face, licensed);
}
