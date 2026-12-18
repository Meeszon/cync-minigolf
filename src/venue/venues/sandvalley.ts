import { sandValleyMonogramPaths } from '../marks/sandvalley-paths';
import type { Venue } from '../types';

const monogramBox = { x: 118.95, y: 0, width: 40.48, height: 30.49 };

export const sandvalley: Venue = {
  id: 'sandvalley',
  name: 'Sand Valley',
  currency: 'USD',
  brand: {
    // OPEN: Venue app names
    appName: 'Sand Valley',
    colors: {
      ink: '#254B49',
      card: '#1C3836',
      buttonFill: 'rgba(125,212,206,0.14)',
      buttonEdge: 'rgba(125,212,206,0.38)',
      cupEdge: '#27504D',
      cupLip: 'rgba(255,255,255,0.12)',
    },
    gradients: {
      ground: { colors: ['#2D5B57', '#254B49', '#152B29'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#326562', '#2A5653'], positions: [0, 1] },
    },
    type: {
      display: {
        faces: {
          400: 'DMSerifDisplay_400Regular',
          500: 'DMSerifDisplay_400Regular',
          600: 'DMSerifDisplay_400Regular',
          700: 'DMSerifDisplay_400Regular',
        },
        tracking: 0,
        capsTracking: 0.1,
        fixedTracking: true,
      },
      figures: {
        faces: {
          400: 'Rubik_500Medium',
          500: 'Rubik_500Medium',
          600: 'Rubik_600SemiBold',
          700: 'Rubik_600SemiBold',
        },
        tracking: 0,
        capsTracking: 0.1,
        fixedTracking: true,
      },
      label: {
        faces: {
          400: 'Rubik_500Medium',
          500: 'Rubik_500Medium',
          600: 'Rubik_600SemiBold',
          700: 'Rubik_600SemiBold',
        },
        tracking: 0,
        capsTracking: 0.1,
        fixedTracking: true,
      },
      body: {
        faces: {
          400: 'HankenGrotesk_400Regular',
          500: 'HankenGrotesk_400Regular',
          600: 'HankenGrotesk_500Medium',
          700: 'HankenGrotesk_600SemiBold',
        },
        tracking: 0,
        capsTracking: 0.1,
        fixedTracking: true,
      },
    },
    // OPEN: Sand Valley logo
    logo: { source: require('../../../assets/brand/sandvalley/logo.svg'), width: 279, height: 80 },
    ball: {
      mark: { paths: sandValleyMonogramPaths, box: monogramBox, size: 0.5209, stroke: 0.53 },
      seatMark: { paths: sandValleyMonogramPaths, box: monogramBox, size: 0.552, stroke: 0 },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 15, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
