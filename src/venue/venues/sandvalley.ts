import { sandValleyMonogramPaths } from '../marks/sandvalley-paths';
import type { Venue } from '../types';

const monogramBox = { x: 118.95, y: 0, width: 40.48, height: 30.49 };

// The ground falls from the site's scrolled-header teal-grey (#425253), its top only as light as
// keeps cream text at 7:1; sheets, card and cup derive from it as for the other venues.
export const sandvalley: Venue = {
  id: 'sandvalley',
  name: 'Sand Valley',
  currency: 'USD',
  brand: {
    // OPEN: Venue app names
    appName: 'Sand Valley',
    colors: {
      ink: '#425253',
      card: '#323E3E',
      buttonFill: 'rgba(150,215,210,0.14)',
      buttonEdge: 'rgba(150,215,210,0.38)',
      cupEdge: '#4A5B5C',
      cupLip: 'rgba(255,255,255,0.12)',
    },
    gradients: {
      ground: { colors: ['#485A5B', '#425253', '#2A3637'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#516566', '#445656'], positions: [0, 1] },
    },
    type: {
      // One weight: its contrast and size carry the hierarchy, as the site's regular headings do.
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
      // A step lighter than nominal, so Rubik's labels stand clear of the text.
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
      // Stroke is CYNC's 12 scaled by the monogram's 40.48 / 915.
      mark: { paths: sandValleyMonogramPaths, box: monogramBox, size: 0.5209, stroke: 0.53 },
      seatMark: { paths: sandValleyMonogramPaths, box: monogramBox, size: 0.552, stroke: 0 },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 9, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
