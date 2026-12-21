import { venueLooks } from '../looks';
import { cyncLogoPaths } from '../marks/cync-paths';
import type { Venue } from '../types';
import { lexendBody, unboundedDisplay, unboundedLabel } from '../typefaces';

const look = venueLooks.cync;

export const cync: Venue = {
  id: 'cync',
  name: look.name,
  currency: 'USD',
  brand: {
    appName: 'CYNC Minigolf',
    colors: {
      ink: look.ink,
      card: '#125027',
      buttonFill: 'rgba(70,210,110,0.14)',
      buttonEdge: 'rgba(70,210,110,0.38)',
      cupEdge: '#296B38',
      cupLip: 'rgba(150,220,160,0.35)',
      momentDim: '#07160C',
      ticketDash: '#9AA59E',
    },
    gradients: {
      ground: look.ground,
      sheet: { colors: ['#279045', '#1F7C3A'], positions: [0, 1] },
    },
    type: {
      display: unboundedDisplay,
      figures: unboundedDisplay,
      label: unboundedLabel,
      body: lexendBody,
    },
    logo: { source: require('../../../assets/brand/cync/logo.svg'), width: 330, height: 330 },
    ball: {
      mark: {
        paths: cyncLogoPaths,
        box: { x: 0, y: 0, width: 915, height: 624 },
        size: 0.5209,
        stroke: 12,
      },
      seatMark: { ...look.mark, size: 0.46, stroke: 0 },
    },
  },
  // OPEN: Sales tax
  rules: { strokeCap: 15, salesTaxPercent: 8 },
  features: { order: true, coupon: true, stats: true },
};
