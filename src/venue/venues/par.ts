import { parLogoPaths } from '../marks/par-paths';
import type { Venue, VenueCourse } from '../types';
import { lexendBody, unboundedDisplay, unboundedLabel } from '../typefaces';

// Sheets are the ground's top colour × 1.12 and × 0.95, as for the other venues; the cup's edge is
// the ground's middle a little lighter.
const fern: VenueCourse = {
  id: 'fern',
  name: 'Fern',
  line: 'Our friendly course. Gentle slopes, good for a first round.',
  skill: 2,
  pars: [2, 3, 2, 3, 4, 2, 3, 3, 2, 3, 2, 4, 3, 2, 3, 4, 2, 3],
  island: require('../../../assets/courses/fern.png'),
  colors: {
    ink: '#166645',
    card: '#0F4E33',
    buttonFill: 'rgba(80,220,150,0.14)',
    buttonEdge: 'rgba(80,220,150,0.38)',
    cupEdge: '#20724D',
    cupLip: 'rgba(150,220,180,0.35)',
  },
  gradients: {
    ground: { colors: ['#1F8559', '#186E49', '#0B3F29'], positions: [0, 0.45, 1] },
    sheet: { colors: ['#239564', '#1D7E55'], positions: [0, 1] },
  },
};

const slate: VenueCourse = {
  id: 'slate',
  name: 'Slate',
  line: 'Our tricky course. Tight corners and long putts.',
  skill: 3,
  pars: [3, 3, 2, 4, 3, 3, 4, 2, 3, 3, 4, 3, 2, 4, 3, 3, 4, 3],
  island: require('../../../assets/courses/slate.png'),
  colors: {
    ink: '#1E4558',
    card: '#163848',
    buttonFill: 'rgba(120,190,230,0.14)',
    buttonEdge: 'rgba(120,190,230,0.38)',
    cupEdge: '#284B5E',
    cupLip: 'rgba(160,205,230,0.3)',
  },
  gradients: {
    ground: { colors: ['#2A5A70', '#20475A', '#0E2433'], positions: [0, 0.45, 1] },
    sheet: { colors: ['#2F657D', '#28566A'], positions: [0, 1] },
  },
};

export const par: Venue = {
  id: 'par',
  name: 'PAR',
  currency: 'USD',
  brand: {
    appName: 'PAR Minigolf',
    // Fern's until a course is picked.
    colors: fern.colors,
    gradients: fern.gradients,
    type: {
      display: unboundedDisplay,
      figures: unboundedDisplay,
      label: unboundedLabel,
      body: lexendBody,
    },
    logo: { source: require('../../../assets/brand/par/logo.svg'), width: 158, height: 115 },
    ball: {
      // 430 of the 512 px print; stroke is CYNC's 12 scaled by 158 / 915.
      mark: {
        paths: parLogoPaths,
        box: { x: 0, y: 0, width: 157.64, height: 114.3 },
        size: 0.5209,
        stroke: 2.07,
      },
      // 1.2 × the CYNC sparkle's size.
      seatMark: {
        paths: parLogoPaths,
        box: { x: 0, y: 0, width: 157.64, height: 114.3 },
        size: 0.552,
        stroke: 0,
      },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 9, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
  // OPEN: Switching course mid-round
  courses: [fern, slate],
};
