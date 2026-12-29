import {
  ballColors,
  type BallAtTeeEvent,
  type BallHoledEvent,
  type BallId,
  type Round,
  type StrokeEvent,
} from '@/domain';
import type { VenueId } from '@/venue/types';

import { courseFor, type HoleCount } from './course';
import { deskCodeFrom, hasDayPass } from './desk-code';
import { createRandom, type Random } from './random';
import type { RoundPlan } from './round-plan';

export type SensorEvent =
  Omit<BallAtTeeEvent, 'seq'> | Omit<StrokeEvent, 'seq'> | Omit<BallHoledEvent, 'seq'>;

export type AutoplayStep =
  | { kind: 'event'; delay: number; event: SensorEvent }
  | { kind: 'phoneJoins'; delay: number; name: string }
  | { kind: 'ballsReturned'; delay: number };

interface PlannedPlay {
  hole: number;
  ball: BallId;
  strokes: number;
  missed: ('tee' | 'stroke' | 'holed')[];
}

interface AutoplayScript {
  steps: AutoplayStep[];
  plays: PlannedPlay[];
}

export const PLAYER_NAMES = ['Alex', 'Sam', 'Robin', 'Jesse', 'Tyler', 'Megan', 'Jordan', 'Casey'];

const HOLE_IN_ONE_BY_PAR: Record<number, number> = { 2: 0.03, 3: 0.015, 4: 0.005 };
const PAST_CAP = 0.015;
const MISSED_TEE = 0.02;
const MISSED_HOLED = 0.02;
const MISSED_STROKE = 0.01;
const OTHER_BALL = 0.15;
const EARLY_TEE = 0.1;

const OVER_PAR: readonly (readonly [number, number])[] = [
  [-1, 15],
  [0, 38],
  [1, 28],
  [2, 12],
  [3, 5],
  [4, 2],
];

const GAP = {
  phoneJoins: [3_000, 10_000],
  firstTee: [5_000, 10_000],
  nextTee: [15_000, 35_000],
  turnTee: [2_000, 5_000],
  earlyTee: [1_000, 3_000],
  firstStroke: [3_000, 8_000],
  stroke: [5_000, 12_000],
  holed: [1_500, 4_000],
  ballsReturned: [30_000, 90_000],
} as const satisfies Record<string, readonly [number, number]>;
const MAX_GAP = 120_000;

// A round started from the dev tools must not pass the desk check, or a claim would autoplay it.
function notADeskCode(code: string): string {
  const desk = deskCodeFrom(code.slice(0, 3));
  return code === desk ? desk.slice(0, 3) + ((Number(desk[3]) + 1) % 10) : code;
}

export function simulatedRound(
  seed: number,
  ballCount: number,
  holes: HoleCount = 18,
  venue: VenueId = 'cync',
): Round {
  const random = createRandom(seed ^ 0x5eed);
  const count = Math.min(6, Math.max(2, Math.round(ballCount)));
  const drawn = String(random.int(0, 9999)).padStart(4, '0');
  const joinCode = notADeskCode(drawn);
  const balls = random
    .shuffle(ballColors)
    .slice(0, count)
    .map((color) => ({ id: color.name.toLowerCase(), colorName: color.name }));
  return {
    id: `round-${seed}`,
    joinCode,
    venue,
    dayPass: hasDayPass(venue),
    course: courseFor(holes),
    balls,
  };
}

export function autoplayScript(options: {
  seed: number;
  round: Round;
  strokeCap: number;
  plan?: RoundPlan;
}): AutoplayScript {
  const { round, strokeCap, plan } = options;
  const random = createRandom(options.seed);
  const gap = (range: readonly [number, number]) => Math.round(random.between(...range));
  const steps: AutoplayStep[] = [];
  const plays: PlannedPlay[] = [];
  const order = round.balls.map((b) => b.id);
  const lastHole = round.course.holes.length - 1;

  let missedTime = 0;
  const push = (step: AutoplayStep) => {
    steps.push({ ...step, delay: Math.min(MAX_GAP, step.delay + missedTime) });
    missedTime = 0;
  };
  const sensor = (range: readonly [number, number], sensorEvent: SensorEvent, missed = false) => {
    if (missed) missedTime += gap(range);
    else push({ kind: 'event', delay: gap(range), event: sensorEvent });
  };

  const planned = plan?.strokes(round.course.holes.map((h) => h.par));
  const joining = plan ? 0 : random.int(0, Math.max(0, order.length - 2));
  for (const name of random.shuffle(PLAYER_NAMES).slice(0, joining)) {
    push({ kind: 'phoneJoins', delay: gap(GAP.phoneJoins), name });
  }

  const firstHoleOrder: BallId[] = [];

  round.course.holes.forEach((hole, i) => {
    const number = hole.number;
    const plannedPlay = (ball: BallId, seat: number): PlannedPlay => ({
      hole: number,
      ball,
      strokes: Math.min(strokeCap, planned?.[seat]?.[i] ?? hole.par),
      missed: [],
    });
    const playOf = new Map(
      order.map((ball, seat) => [
        ball,
        planned
          ? plannedPlay(ball, seat)
          : planPlay(random, number, hole.par, ball, strokeCap, i !== lastHole),
      ]),
    );
    const turnOrder = i === 0 ? order : [...firstHoleOrder];
    const waiting = [...turnOrder];
    let lastDone: BallId | null = null;
    let teedEarly: BallId | null = null;

    const chooseNext = (canSwap: boolean): BallId | undefined => {
      const start = lastDone === null ? 0 : turnOrder.indexOf(lastDone) + 1;
      const rotated = [...turnOrder.slice(start), ...turnOrder.slice(0, start)];
      const [named, ...others] = rotated.filter((ball) => waiting.includes(ball));
      if (canSwap && others.length > 0 && random.chance(OTHER_BALL)) {
        return others[random.int(0, others.length - 1)];
      }
      return named;
    };

    for (let ball = chooseNext(i > 0); ball !== undefined;) {
      const play = playOf.get(ball)!;
      const first = waiting.length === turnOrder.length;
      waiting.splice(waiting.indexOf(ball), 1);
      if (i === 0 && first) play.missed = play.missed.filter((m) => m !== 'tee');
      // OPEN: Tee sensor on every turn
      if (ball !== teedEarly) {
        const range = !first ? GAP.turnTee : i === 0 ? GAP.firstTee : GAP.nextTee;
        sensor(range, { type: 'ballAtTee', hole: number, ball }, play.missed.includes('tee'));
      }
      if (i === 0) firstHoleOrder.push(ball);
      if (!play.missed.includes('holed')) lastDone = ball;

      const next = chooseNext(true);
      const early =
        next !== undefined && !playOf.get(next)!.missed.includes('tee') && random.chance(EARLY_TEE);
      const earlyAfter = early ? random.int(0, play.strokes - 1) : -1;
      teedEarly = early ? next : null;

      const missedStrokes = play.missed.filter((m) => m === 'stroke').length;
      const missedAt = new Set(
        random.shuffle([...Array(play.strokes).keys()]).slice(0, missedStrokes),
      );
      for (let s = 0; s < play.strokes; s++) {
        const range = s === 0 ? GAP.firstStroke : GAP.stroke;
        sensor(range, { type: 'stroke', hole: number, ball }, missedAt.has(s));
        if (s === earlyAfter) {
          sensor(GAP.earlyTee, { type: 'ballAtTee', hole: number, ball: next! });
        }
      }
      const missedHoled = play.missed.includes('holed');
      sensor(GAP.holed, { type: 'ballHoled', hole: number, ball }, missedHoled);
      plays.push(play);
      ball = next;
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
  const play: PlannedPlay = { hole, ball, strokes: 1, missed: [] };
  if (random.chance(PAST_CAP)) {
    play.strokes = strokeCap + random.int(0, 2);
  } else if (!random.chance(HOLE_IN_ONE_BY_PAR[par] ?? 0.01)) {
    play.strokes = Math.min(strokeCap, Math.max(2, par + random.weighted(OVER_PAR)));
  }

  if (!canMiss) return play;
  if (random.chance(MISSED_TEE)) play.missed.push('tee');
  if (random.chance(MISSED_HOLED)) {
    play.missed.push('holed');
  } else {
    for (let s = 0; s < play.strokes; s++) {
      if (random.chance(MISSED_STROKE)) play.missed.push('stroke');
    }
  }
  return play;
}
