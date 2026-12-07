import { cyncLogoPaths, cyncSparkle } from '../marks/cync-paths';
import type { Venue } from '../types';
import { lexendBody, unboundedDisplay, unboundedLabel } from '../typefaces';

// Colours from the App walkthrough: the default "Putting green" ground (cyncGround()), and its
// sheet gradient ("sheets" in the Round not started screen).
//
// Ball marks: the walkthrough's ball print (drawLogo, printArt).
export const cync: Venue = {
  id: 'cync',
  name: 'CYNC',
  brand: {
    appName: 'CYNC Minigolf',
    colors: {
      ink: '#17602F',
      card: '#125027',
      buttonFill: 'rgba(70,210,110,0.14)',
      buttonEdge: 'rgba(70,210,110,0.38)',
      cupEdge: '#296B38',
      cupLip: 'rgba(150,220,160,0.35)',
    },
    gradients: {
      ground: { colors: ['#23803F', '#1A6B34', '#0E4321'], positions: [0, 0.45, 1] },
      sheet: { colors: ['#279045', '#1F7C3A'], positions: [0, 1] },
    },
    type: { display: unboundedDisplay, label: unboundedLabel, body: lexendBody },
    logo: { source: require('../../../assets/brand/cync/logo.svg'), width: 330, height: 330 },
    ball: {
      // The full logo, 430 of the 512 px print (0.62 of the radius each side), thickened by 12 units.
      mark: {
        paths: cyncLogoPaths,
        box: { x: 0, y: 0, width: 915, height: 624 },
        size: 0.5209,
        stroke: 12,
      },
      // The sparkle alone, 46% of the seat ball (its 342-unit box centred on the sparkle).
      seatMark: {
        paths: [cyncSparkle],
        box: { x: 286, y: -6, width: 342, height: 342 },
        size: 0.46,
        stroke: 0,
      },
    },
  },
  rules: { strokeCap: 9 },
  features: { order: true, coupon: true, stats: true },
};
