// Worked out in advance from a seed, so a round can be rebuilt after a relaunch.

import {
  ballColors,
  type BallAtTeeEvent,
  type BallHoledEvent,
  type BallId,
  type Round,
  type StrokeEvent,
} from '@/domain';

import { simulatedCourse } from './course';
import { createRandom, type Random } from './random';

export type SensorEvent =
  Omit<BallAtTeeEvent, 'seq'> | Omit<StrokeEvent, 'seq'> | Omit<BallHoledEvent, 'seq'>;

/** `delay` ms (at 1×) after the step before it. */
export type AutoplayStep =
  | { kind: 'event'; delay: number; event: SensorEvent }
  | { kind: 'phoneJoins'; delay: number; name: string }
  | { kind: 'ballsReturned'; delay: number };

/** For tests and the debug readout. */
export interface PlannedPlay {
  hole: number;
  ball: BallId;
  /** Including any the sensor missed. */
  strokes: number;
  outcome: 'holed' | 'capped';
  /** Sensor events that never arrive. */
  missed: ('tee' | 'stroke' | 'holed')[];
}

export interface AutoplayScript {
  steps: AutoplayStep[];
  plays: PlannedPlay[];
}

export const PLAYER_NAMES = ['Alex', 'Sam', 'Robin', 'Jesse', 'Tyler', 'Megan', 'Jordan', 'Casey'];

/** Per ball per hole unless said otherwise. */
const HOLE_IN_ONE_BY_PAR: Record<number, number> = { 2: 0.03, 3: 0.015, 4: 0.005 };
const CAPPED = 0.015;
const MISSED_TEE = 0.02;
const MISSED_HOLED = 0.02;
/** Per stroke. */
const MISSED_STROKE = 0.01;

/** For a hole that is not a hole in one. */
const OVER_PAR: readonly (readonly [number, number])[] = [
  [-1, 15],
  [0, 38],
  [1, 28],
  [2, 12],
  [3, 5],
  [4, 2],
];

/** [min, max] ms at 1×. */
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

/** 2–6 balls in a seeded order and a 4-digit join code. */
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

  /** Missed events still take their time, so the next step waits for it too. */
  let missedTime = 0;
  const push = (step: AutoplayStep) => {
    steps.push({ ...step, delay: Math.min(MAX_GAP, step.delay + missedTime) });
    missedTime = 0;
  };
  const sensor = (range: readonly [number, number], sensorEvent: SensorEvent, missed = false) => {
    if (missed) missedTime += gap(range);
    else push({ kind: 'event', delay: gap(range), event: sensorEvent });
  };

  // At least one seat stays open for this phone.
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

    holePlays.forEach((play, b) => {
      const range = b === 0 ? (i === 0 ? GAP.firstTee : GAP.nextTee) : GAP.teeAfterTee;
      sensor(
        range,
        { type: 'ballAtTee', hole: number, ball: play.ball },
        play.missed.includes('tee'),
      );
    });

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
  // A missed cup and missed strokes never come together, so every hole keeps a stroke.
  if (play.outcome === 'holed' && random.chance(MISSED_HOLED)) {
    play.missed.push('holed');
  } else if (play.outcome === 'holed') {
    for (let s = 0; s < play.strokes; s++) {
      if (random.chance(MISSED_STROKE)) play.missed.push('stroke');
    }
  }
  return play;
}
