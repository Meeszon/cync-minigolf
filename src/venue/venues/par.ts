import { parLogoPaths } from '../marks/par-paths';
import type { Venue } from '../types';
import { lexendBody, unboundedDisplay, unboundedLabel } from '../typefaces';

export const par: Venue = {
  id: 'par',
  name: 'PAR',
  brand: {
    appName: 'PAR Minigolf',
    colors: {
      ink: '#1E382A',
      card: '#182F23',
      buttonFill: 'rgba(105,175,135,0.14)',
      buttonEdge: 'rgba(105,175,135,0.38)',
      cupEdge: '#294232',
      cupLip: 'rgba(167,203,177,0.3)',
    },
    gradients: {
      ground: { colors: ['#2A4C39', '#213F2F', '#14271D'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#2F553F', '#274936'], positions: [0, 1] },
    },
    type: { display: unboundedDisplay, label: unboundedLabel, body: lexendBody },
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
};
