import type { Typeface } from './types';

// Shared by CYNC and PAR.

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
