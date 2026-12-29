import type { Ball, BallId, CouponId, RoundEvent } from '@/domain';
import type { VenueId } from '@/venue/types';

import type { PhoneId } from '../round-service';
import type { HoleCount } from './course';
import type { RoundEnding } from './simulator';
import type { AutoplaySpeed } from './types';

export interface SavedSimulation {
  version: 1;
  // Absent in rounds saved before every hole in one earned a coupon.
  roundId?: string;
  earlierCoupons?: [CouponId, boolean][];
  // Absent in rounds saved before desk rounds.
  joinCode?: string;
  // Absent in rounds saved before rounds named their venue.
  venue?: VenueId;
  seed: number;
  ballCount: number;
  // Absent in rounds saved before 9-hole rounds.
  holes?: HoleCount;
  // Absent in rounds saved before day passes.
  balls?: Ball[];
  seated?: boolean;
  events: RoundEvent[];
  stepsDone: number;
  claims: [BallId, PhoneId][];
  speed: AutoplaySpeed;
  playing: boolean;
  endedBy: RoundEnding | null;
}
