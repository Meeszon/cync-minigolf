import { pgaFriscoBalePaths, pgaFriscoLogoPaths } from '../marks/pgafrisco-paths';
import type { Typeface, Venue } from '../types';

// pgafrisco.com sets every heading in Clarendon Wide Regular with no tracking, and its Libre
// Franklin at 0.03 em, caps at 0.12 em, buttons no lighter than Medium.
const clarendonWide: Typeface = {
  faces: {
    400: 'ClarendonWide-Regular',
    500: 'ClarendonWide-Regular',
    600: 'ClarendonWide-Regular',
    700: 'ClarendonWide-Regular',
  },
  tracking: 0,
  capsTracking: 0.12,
  fixedTracking: true,
  webFace: { family: 'clarendon-wide', weight: 400 },
};

const libreFranklin: Typeface['faces'] = {
  400: 'LibreFranklin_400Regular',
  500: 'LibreFranklin_500Medium',
  600: 'LibreFranklin_600SemiBold',
  700: 'LibreFranklin_700Bold',
};

// The ground is the site's navies a step lighter; sheets, card, cup and buttons derive from it as for
// the other venues (the site's gold, tinted over navy, turned the round buttons grey).
export const pgafrisco: Venue = {
  id: 'pgafrisco',
  name: 'PGA Frisco',
  currency: 'USD',
  brand: {
    // OPEN: Venue app names
    appName: 'PGA Frisco',
    colors: {
      ink: '#051F51',
      card: '#04173D',
      buttonFill: 'rgba(110,165,255,0.14)',
      buttonEdge: 'rgba(110,165,255,0.38)',
      cupEdge: '#0D2355',
      cupLip: 'rgba(255,255,255,0.12)',
    },
    gradients: {
      ground: { colors: ['#062A6D', '#051F51', '#061535'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#072F7A', '#062868'], positions: [0, 1] },
    },
    type: {
      display: clarendonWide,
      label: {
        faces: { ...libreFranklin, 400: 'LibreFranklin_500Medium' },
        tracking: 0.03,
        capsTracking: 0.12,
        fixedTracking: true,
      },
      body: { faces: libreFranklin, tracking: 0.03, capsTracking: 0.12, fixedTracking: true },
    },
    // OPEN: Clarendon Wide licence
    webFontKit: 'https://use.typekit.net/brn0qko.css',
    // OPEN: PGA Frisco logo
    logo: { source: require('../../../assets/brand/pgafrisco/logo.svg'), width: 193, height: 257 },
    ball: {
      // The line art fills in under any added stroke.
      mark: {
        paths: pgaFriscoLogoPaths,
        box: { x: 0, y: 0.99, width: 192.02, height: 256.01 },
        size: 0.5209,
        stroke: 0,
      },
      seatMark: {
        paths: pgaFriscoBalePaths,
        box: { x: 35.8, y: 0.99, width: 120.44, height: 149.18 },
        size: 0.46,
        stroke: 0,
      },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 9, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
