import type { BallId } from '@/domain';

import type { PhoneId } from '../round-service';
import type { HoleCount } from './course';
import { carriedSeats } from './next-round';
import type { Simulation } from './simulator';

interface PlannedSeat {
  name: string | null;
  joined: boolean;
}

export interface RoundPlan {
  ballCount: number;
  holes: HoleCount;
  seats: readonly PlannedSeat[];
  strokes: (pars: readonly number[]) => readonly (readonly number[])[];
}

export function seatPlanned(sim: Simulation, { seats }: RoundPlan) {
  const claims = new Map<BallId, PhoneId>();
  const players = sim.round.balls.map(({ id, colorName }, i) => {
    const { name = null, joined = false } = seats[i] ?? {};
    if (joined) claims.set(id, `simulated-phone-${claims.size + 1}`);
    return { ball: id, name: name ?? colorName, named: name !== null, claimed: joined };
  });
  sim.claims = claims;
  sim.events = carriedSeats(players, claims);
}
