import { tapinsMarkPaths } from '../marks/tapins-paths';
import type { Venue } from '../types';

// Colours from the App walkthrough: the "Tap Ins green" ground (cyncGround()) and its sheet
// gradient ("sheets").
//
// Type from the walkthrough's Tap Ins CSS (--tap-df, --tap-bf, "Area TL"): New Kansas for headings
// and numbers, Area Normal for body and labels, each set heavier than the nominal weight.
// - Body ("Area TI"): 400 Bold, 500 Extrabold, 600 and up Black.
// - Labels ("Area TL", the default of the tapLabels tweak): 400 Extrabold, 500 and up Extrablack.
// - Display ("New Kansas TI"): 400 Medium, 500 and 600 SemiBold, 700 Bold. These are the
//   walkthrough's own @font-face weight ranges, checked against the font files on the canvas.
// Tracking: New Kansas 0.035em and caps 0.1em; Area labels 0.025em and caps 0.1em; Area body 0.
//
// Ball marks: the walkthrough's ball print (PAR_MARKS.tapins, parDraw, printArt).
export const tapins: Venue = {
  id: 'tapins',
  name: 'Tap Ins',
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
      display: {
        faces: {
          400: 'NewKansas-Medium',
          500: 'NewKansas-SemiBold',
          600: 'NewKansas-SemiBold',
          700: 'NewKansas-Bold',
        },
        tracking: 0.035,
        capsTracking: 0.1,
        fixedTracking: true,
      },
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
    // OPEN: Tap Ins logo. A stand-in traced from the walkthrough's Tap Ins ball mark.
    logo: { source: require('../../../assets/brand/tapins/logo.svg'), width: 472, height: 472 },
    ball: {
      // The ball from their logo, 330 of the 512 px print, thickened by 12 × 158 / 915 units.
      mark: {
        paths: tapinsMarkPaths,
        box: { x: 15.5, y: 22, width: 472, height: 472 },
        size: 0.3996,
        stroke: 2.07,
      },
      // On the seat ball 0.9 × the CYNC sparkle's 46% (PAR_MARK_SEAT.tapins).
      seatMark: {
        paths: tapinsMarkPaths,
        box: { x: 15.5, y: 22, width: 472, height: 472 },
        size: 0.414,
        stroke: 0,
      },
    },
  },
  rules: { strokeCap: 9 },
  features: { order: true, coupon: true, stats: true },
};
