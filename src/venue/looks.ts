import { cyncSparkle } from './marks/cync-paths';
import { parLogoPaths } from './marks/par-paths';
import { sandValleyMonogramPaths } from './marks/sandvalley-paths';
import { tapinsMarkPaths } from './marks/tapins-paths';
import type { BallMark, Gradient, VenueId } from './types';

interface Look {
  ground: Gradient;
  ink: string;
}

export interface VenueLook extends Look {
  name: string;
  mark: Pick<BallMark, 'paths' | 'box'>;
}

export const courseLooks = {
  fern: {
    ground: { colors: ['#1F8559', '#186E49', '#0B3F29'], positions: [0, 0.45, 1] },
    ink: '#166645',
  },
  slate: {
    ground: { colors: ['#2A5A70', '#20475A', '#0E2433'], positions: [0, 0.45, 1] },
    ink: '#1E4558',
  },
} satisfies Record<string, Look>;

export const venueLooks: Readonly<Record<VenueId, VenueLook>> = {
  cync: {
    name: 'CYNC',
    ground: { colors: ['#23803F', '#1A6B34', '#0E4321'], positions: [0, 0.45, 1] },
    ink: '#17602F',
    mark: { paths: [cyncSparkle], box: { x: 286, y: -6, width: 342, height: 342 } },
  },
  par: {
    name: 'PAR',
    ...courseLooks.fern,
    mark: { paths: parLogoPaths, box: { x: 0, y: 0, width: 157.64, height: 114.3 } },
  },
  tapins: {
    name: 'Tap Ins',
    ground: { colors: ['#00664F', '#005342', '#00332A'], positions: [0, 0.45, 1] },
    ink: '#004A3C',
    mark: { paths: tapinsMarkPaths, box: { x: 15.5, y: 22, width: 472, height: 472 } },
  },
  sandvalley: {
    name: 'Sand Valley',
    ground: { colors: ['#2D5B57', '#254B49', '#152B29'], positions: [0, 0.45, 1] },
    ink: '#254B49',
    mark: {
      paths: sandValleyMonogramPaths,
      box: { x: 118.95, y: 0, width: 40.48, height: 30.49 },
    },
  },
};
