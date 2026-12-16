import type { TextStyle } from 'react-native';

import type { Venue, VenueColors } from '@/venue/types';

import { resolveFontFace } from './fonts/font-faces';
import { capCentreNudge } from './fonts/font-metrics';
import type { LicensedFontAssets } from './fonts/licensed-fonts';
import { webFontStyle } from './fonts/web-fonts';
import { buttonShadow, fade, roundFade, sharedColors, toastShadow } from './colors';
import { fixLayout, layout, radii, roundLayout, spacing } from './layout';
import { motion } from './motion';
import { textVariants, type TextVariant, type TextVariantSpec } from './typography';

export interface Theme {
  venue: Venue;
  colors: typeof sharedColors & VenueColors;
  gradients: Venue['brand']['gradients'];
  text: Readonly<Record<TextVariant, TextStyle>>;
  spacing: typeof spacing;
  radii: typeof radii;
  layout: typeof layout;
  buttonShadow: string;
  toastShadow: string;
  fade: typeof fade;
  motion: typeof motion;
  round: typeof roundLayout;
  roundFade: typeof roundFade;
  fix: typeof fixLayout;
}

function textStyle(venue: Venue, spec: TextVariantSpec, licensed: LicensedFontAssets): TextStyle {
  const typeface = venue.brand.type[spec.role];
  const { family } = resolveFontFace(typeface.faces[spec.weight], licensed);
  const tracking = spec.caps ? typeface.capsTracking : typeface.tracking;
  const own = typeface.fixedTracking ? undefined : spec.letterSpacing;
  const fonts = { fontFamily: family, ...webFontStyle(typeface, spec.weight, family) };
  // Display text sits in boxes: its capitals go mid-line in every face, as Unbounded's do.
  const nudge = spec.role === 'display' ? capCentreNudge({ ...fonts, fontSize: spec.size }) : 0;
  return {
    ...fonts,
    fontSize: spec.size,
    lineHeight: spec.lineHeight,
    letterSpacing: own ?? Math.round(spec.size * tracking * 100) / 100,
    ...(spec.caps && { textTransform: 'uppercase' }),
    ...(nudge !== 0 && { transform: [{ translateY: nudge }] }),
  };
}

/** Builds the theme for a venue. Licensed fonts that are not linked fall back to their stand-ins. */
export function createTheme(venue: Venue, licensed: LicensedFontAssets): Theme {
  const text = Object.fromEntries(
    Object.entries(textVariants).map(([variant, spec]) => [
      variant,
      textStyle(venue, spec, licensed),
    ]),
  ) as Record<TextVariant, TextStyle>;

  return {
    venue,
    colors: { ...sharedColors, ...venue.brand.colors },
    gradients: venue.brand.gradients,
    text,
    spacing,
    radii,
    layout,
    buttonShadow,
    toastShadow,
    fade,
    motion,
    round: roundLayout,
    roundFade,
    fix: fixLayout,
  };
}

/** Every font file a venue uses, keyed by family name, ready for expo-font. */
export function venueFontAssets(
  venue: Venue,
  licensed: LicensedFontAssets,
): Record<string, number> {
  const assets: Record<string, number> = {};
  for (const typeface of Object.values(venue.brand.type)) {
    for (const face of Object.values(typeface.faces)) {
      const { family, asset } = resolveFontFace(face, licensed);
      assets[family] = asset;
    }
  }
  return assets;
}
