import { sandValleyMonogramPaths } from '../marks/sandvalley-paths';
import type { Venue } from '../types';

const monogramBox = { x: 118.95, y: 0, width: 40.48, height: 30.49 };

// The site's dark teal (#2E4042) with the green of its pines and fairways, the ground's top only as
// light as keeps cream text at 7:1; sheets, card and cup derive from it as for the other venues.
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
      // DM Serif's hairlines thin out at score sizes; the site sets its figures in its sans too.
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
