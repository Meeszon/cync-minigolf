import type { AutoplaySpeed, HoleCount } from '@/round/simulator';
import type { VenueId } from '@/venue/types';
import { venueIds, venues } from '@/venue/venues';

import type { DevOption } from './dev-ui';

export type Play = 'pause' | AutoplaySpeed;

export const BALL_COUNTS: DevOption<number>[] = [2, 3, 4, 5, 6].map((n) => ({
  value: n,
  label: `${n}`,
}));
export const HOLE_COUNTS: DevOption<HoleCount>[] = [
  { value: 9, label: '9' },
  { value: 18, label: '18' },
];
const SHORT_NAMES: Partial<Record<VenueId, string>> = { sandvalley: 'Sand' };

export const VENUES = venueIds.map((id) => ({
  value: id,
  label: SHORT_NAMES[id] ?? venues[id].name,
}));
export const STRIP_VENUES = VENUES.filter((v) => v.value !== 'cync');
