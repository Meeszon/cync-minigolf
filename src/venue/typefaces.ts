import type { Typeface } from './types';

// The type shared by CYNC and PAR: Unbounded for display and labels, Lexend for body.
// Tracking from the App walkthrough: h1 at 32px is -0.5px; uppercase Unbounded labels are 0.06em;
// uppercase Lexend captions ("cp-caps") are 1.6px at 11px.

export const unboundedDisplay: Typeface = {
  faces: {
    400: 'Unbounded_400Regular',
    500: 'Unbounded_500Medium',
    600: 'Unbounded_600SemiBold',
    700: 'Unbounded_700Bold',
  },
  tracking: -0.5 / 32,
  capsTracking: 0.06,
  ballFace: 'Unbounded_800ExtraBold',
};

export const unboundedLabel: Typeface = {
  faces: unboundedDisplay.faces,
  tracking: 0,
  capsTracking: 0.06,
};

export const lexendBody: Typeface = {
  faces: {
    400: 'Lexend_400Regular',
    500: 'Lexend_500Medium',
    600: 'Lexend_600SemiBold',
    700: 'Lexend_700Bold',
  },
  tracking: 0,
  capsTracking: 1.6 / 11,
};
