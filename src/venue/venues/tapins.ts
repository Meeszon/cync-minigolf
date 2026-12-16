import { tapinsMarkPaths } from '../marks/tapins-paths';
import type { Typeface, Venue } from '../types';

const newKansas: Typeface = {
  faces: {
    400: 'NewKansas-Medium',
    500: 'NewKansas-SemiBold',
    600: 'NewKansas-SemiBold',
    700: 'NewKansas-Bold',
  },
  tracking: 0.035,
  capsTracking: 0.1,
  fixedTracking: true,
};

// Tap Ins sets its type heavier than the nominal weight (the venue's own CSS weight ranges).
export const tapins: Venue = {
  id: 'tapins',
  name: 'Tap Ins',
  currency: 'USD',
  brand: {
    appName: 'Tap Ins at the Greenhouse',
    colors: {
      ink: '#004A3C',
      card: '#003D32',
      buttonFill: 'rgba(25,255,200,0.14)',
      buttonEdge: 'rgba(25,255,200,0.38)',
      cupEdge: '#0A533D',
      cupLip: 'rgba(255,255,255,0.12)',
    },
    gradients: {
      ground: { colors: ['#00664F', '#005342', '#00332A'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#007357', '#00614A'], positions: [0, 1] },
    },
    type: {
      display: newKansas,
      figures: newKansas,
      label: {
        faces: {
          400: 'AreaNormal-Extrabold',
          500: 'AreaNormal-Extrablack',
          600: 'AreaNormal-Extrablack',
          700: 'AreaNormal-Extrablack',
        },
        tracking: 0.025,
        capsTracking: 0.1,
        fixedTracking: true,
      },
      body: {
        faces: {
          400: 'AreaNormal-Bold',
          500: 'AreaNormal-Extrabold',
          600: 'AreaNormal-Black',
          700: 'AreaNormal-Black',
        },
        tracking: 0,
        capsTracking: 1.6 / 11,
      },
    },
    // OPEN: Tap Ins logo.
    logo: { source: require('../../../assets/brand/tapins/logo.svg'), width: 472, height: 472 },
    ball: {
      // 330 of the 512 px print; stroke is CYNC's 12 scaled by 158 / 915.
      mark: {
        paths: tapinsMarkPaths,
        box: { x: 15.5, y: 22, width: 472, height: 472 },
        size: 0.3996,
        stroke: 2.07,
      },
      // 0.9 × the CYNC sparkle's size.
      seatMark: {
        paths: tapinsMarkPaths,
        box: { x: 15.5, y: 22, width: 472, height: 472 },
        size: 0.414,
        stroke: 0,
      },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 9, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
