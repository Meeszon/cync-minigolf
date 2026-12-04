// The simulator's autoplay: a believable round, worked out in advance from a seed. The same seed
// gives the same round, so tests are stable and a round can be rebuilt after a relaunch.

import { ballColors } from '@/components/ball/ball-colors';
import type { BallAtTeeEvent, BallHoledEvent, BallId, Round, StrokeEvent } from '@/domain';

import { simulatedCourse } from './course';
import { createRandom, type Random } from './random';

/** A sensor event before the simulator gives it its `seq`. */
export type SensorEvent =
  Omit<BallAtTeeEvent, 'seq'> | Omit<StrokeEvent, 'seq'> | Omit<BallHoledEvent, 'seq'>;

/** One thing that happens, `delay` milliseconds (at 1×) after the step before it. */
export type AutoplayStep =
  | { kind: 'event'; delay: number; event: SensorEvent }
  /** Another phone joins: it claims the first open seat and names its player. */
  | { kind: 'phoneJoins'; delay: number; name: string }
  /** The group hands the balls back at the desk: the round service ends the round. */
  | { kind: 'ballsReturned'; delay: number };

/** What the script plans for one ball on one hole. For tests and the debug readout. */
export interface PlannedPlay {
  hole: number;
  ball: BallId;
  /** Strokes played, including any the sensor missed. */
  strokes: number;
  /** holed: in the cup. capped: played to the stroke cap without holing. */
  outcome: 'holed' | 'capped';
  /** Sensor events that never arrive. */
  missed: ('tee' | 'stroke' | 'holed')[];
}

export interface AutoplayScript {
  steps: AutoplayStep[];
  plays: PlannedPlay[];
}

/** Names the simulated players type. */
export const PLAYER_NAMES = ['Alex', 'Sam', 'Robin', 'Jesse', 'Tyler', 'Megan', 'Jordan', 'Casey'];

/** Chances, per ball per hole unless said otherwise. */
const HOLE_IN_ONE_BY_PAR: Record<number, number> = { 2: 0.03, 3: 0.015, 4: 0.005 };
const CAPPED = 0.015;
const MISSED_TEE = 0.02;
const MISSED_HOLED = 0.02;
/** Per stroke. */
const MISSED_STROKE = 0.01;

/** Strokes over par for a hole that is not a hole in one. */
const OVER_PAR: readonly (readonly [number, number])[] = [
  [-1, 15],
  [0, 38],
  [1, 28],
  [2, 12],
  [3, 5],
  [4, 2],
];

/** Gaps in milliseconds at 1×, as [min, max]. */
const GAP = {
  phoneJoins: [3_000, 10_000],
  firstTee: [5_000, 10_000],
  nextTee: [15_000, 35_000],
  teeAfterTee: [1_500, 4_000],
  firstStroke: [4_000, 10_000],
  stroke: [5_000, 12_000],
  holed: [1_500, 4_000],
  ballsReturned: [30_000, 90_000],
} as const satisfies Record<string, readonly [number, number]>;
const MAX_GAP = 120_000;

/** A simulated round: the made-up course, 2–6 balls in a seeded order and a 4-digit join code. */
export function simulatedRound(seed: number, ballCount: number): Round {
  const random = createRandom(seed ^ 0x5eed);
  const count = Math.min(6, Math.max(2, Math.round(ballCount)));
  const joinCode = String(random.int(0, 9999)).padStart(4, '0');
  const balls = random
    .shuffle(ballColors)
    .slice(0, count)
    .map((color) => ({ id: color.name.toLowerCase(), colorName: color.name }));
  return { joinCode, course: simulatedCourse, balls };
}

/** Plans the whole round: phones joining, every hole for every ball, the balls returned. */
export function autoplayScript(options: {
  seed: number;
  round: Round;
  strokeCap: number;
}): AutoplayScript {
  const { round, strokeCap } = options;
  const random = createRandom(options.seed);
  const gap = (range: readonly [number, number]) => Math.round(random.between(...range));
  const steps: AutoplayStep[] = [];
  const plays: PlannedPlay[] = [];
  const order = round.balls.map((b) => b.id);
  const lastHole = round.course.holes.length - 1;

  /** Time of events the sensors missed: it still passes, so the next step waits for it too. */
  let missedTime = 0;
  const push = (step: AutoplayStep) => {
    steps.push({ ...step, delay: Math.min(MAX_GAP, step.delay + missedTime) });
    missedTime = 0;
  };
  const sensor = (range: readonly [number, number], sensorEvent: SensorEvent, missed = false) => {
    if (missed) missedTime += gap(range);
    else push({ kind: 'event', delay: gap(range), event: sensorEvent });
  };

  // Some of the others join on their own phones. At least one seat stays open for this phone.
  const joining = random.int(0, Math.max(0, order.length - 2));
  for (const name of random.shuffle(PLAYER_NAMES).slice(0, joining)) {
    push({ kind: 'phoneJoins', delay: gap(GAP.phoneJoins), name });
  }

  round.course.holes.forEach((hole, i) => {
    const number = hole.number;
    // The last hole always finishes on the sensors, so the round ends by itself.
    const holePlays = order.map((ball) =>
      planPlay(random, number, hole.par, ball, strokeCap, i !== lastHole),
    );

    // The group arrives at the tee, in the order of the group.
    holePlays.forEach((play, b) => {
      const range = b === 0 ? (i === 0 ? GAP.firstTee : GAP.nextTee) : GAP.teeAfterTee;
      sensor(
        range,
        { type: 'ballAtTee', hole: number, ball: play.ball },
        play.missed.includes('tee'),
      );
    });

    // Each plays the hole out, then the next one starts.
    for (const play of holePlays) {
      const missedStrokes = play.missed.filter((m) => m === 'stroke').length;
      const missedAt = new Set(
        random.shuffle([...Array(play.strokes).keys()]).slice(0, missedStrokes),
      );
      for (let s = 0; s < play.strokes; s++) {
        const range = s === 0 ? GAP.firstStroke : GAP.stroke;
        sensor(range, { type: 'stroke', hole: number, ball: play.ball }, missedAt.has(s));
      }
      if (play.outcome === 'holed') {
        const missed = play.missed.includes('holed');
        sensor(GAP.holed, { type: 'ballHoled', hole: number, ball: play.ball }, missed);
      }
      plays.push(play);
    }
  });

  push({ kind: 'ballsReturned', delay: gap(GAP.ballsReturned) });
  return { steps, plays };
}

function planPlay(
  random: Random,
  hole: number,
  par: number,
  ball: BallId,
  strokeCap: number,
  /** Whether the sensors may miss something on this hole. */
  canMiss: boolean,
): PlannedPlay {
  const play: PlannedPlay = { hole, ball, strokes: 1, outcome: 'holed', missed: [] };
  if (random.chance(CAPPED)) {
    play.outcome = 'capped';
    play.strokes = strokeCap;
  } else if (!random.chance(HOLE_IN_ONE_BY_PAR[par] ?? 0.01)) {
    play.strokes = Math.min(strokeCap, Math.max(2, par + random.weighted(OVER_PAR)));
  }

  if (!canMiss) return play;
  if (random.chance(MISSED_TEE)) play.missed.push('tee');
  // A missed cup and missed strokes never come together, so every hole keeps at least a stroke.
  if (play.outcome === 'holed' && random.chance(MISSED_HOLED)) {
    play.missed.push('holed');
  } else if (play.outcome === 'holed') {
    for (let s = 0; s < play.strokes; s++) {
      if (random.chance(MISSED_STROKE)) play.missed.push('stroke');
    }
  }
  return play;
}
