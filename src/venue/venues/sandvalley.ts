import { venueLooks } from '../looks';
import type { Venue } from '../types';

const look = venueLooks.sandvalley;

export const sandvalley: Venue = {
  id: 'sandvalley',
  name: look.name,
  currency: 'USD',
  brand: {
    // OPEN: Venue app names
    appName: 'Sand Valley',
    colors: {
      ink: look.ink,
      card: '#1C3836',
      buttonFill: 'rgba(125,212,206,0.14)',
      buttonEdge: 'rgba(125,212,206,0.38)',
      cupEdge: '#27504D',
      cupLip: 'rgba(255,255,255,0.12)',
    },
    gradients: {
      ground: look.ground,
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
      mark: { ...look.mark, size: 0.5209, stroke: 0.53 },
      seatMark: { ...look.mark, size: 0.552, stroke: 0 },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 15, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
