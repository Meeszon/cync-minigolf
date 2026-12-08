// What the Hole in one moment shows and when, from the game state. Pure.

import {
  colorsOf,
  type BallId,
  type GameState,
  type HoleInOne,
  type HoleScore,
  type Round,
} from '@/domain';
import type { VenueFeatures } from '@/venue/types';

import type { MomentKind } from './moment-plan';

export const HIO_COPY = {
  title: 'Hole in one!',
  onTheHouse: 'On the house',
  prize: 'Free drink',
  useIt: 'Use it today',
  sub: 'On the house. Order it now, or later from the Order tab.',
  order: 'Order your drink',
  keepPlaying: 'Keep playing',
} as const;

/** The coupon moment only for the hole in one that earned a still-unused coupon. */
export function momentKind(
  game: GameState,
  hio: HoleInOne,
  features: Pick<VenueFeatures, 'coupon'>,
): MomentKind {
  const { coupon } = game;
  const earned = coupon !== null && coupon.ball === hio.ball && coupon.hole === hio.hole;
  return features.coupon && earned && !coupon.redeemed ? 'coupon' : 'later';
}

/** The Order tab's dot: a coupon earned and unused, where the venue has the coupon and Order. */
export function couponWaiting(
  game: GameState,
  features: Pick<VenueFeatures, 'coupon' | 'order'>,
): boolean {
  return features.coupon && features.order && game.coupon !== null && !game.coupon.redeemed;
}

/**
 * The game as shown while a moment plays: the turn held on the ball that holed. The game itself
 * has already moved on, so nothing that happens meanwhile is lost.
 */
export function holdTurn(game: GameState, round: Round, hio: HoleInOne): GameState {
  const firstHole = round.course.holes[0]?.number;
  // Hole 1 goes round in group order; every later hole in the same order (the game's turnOrder).
  const turnOrder =
    game.status === 'playing' && game.currentHole === hio.hole
      ? game.turnOrder
      : hio.hole === firstHole
        ? round.balls.map((b) => b.id)
        : game.turnOrder;
  const holeOf = (ball: BallId): HoleScore | undefined =>
    game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hio.hole);
  const start = turnOrder.indexOf(hio.ball) + 1;
  const after = [...turnOrder.slice(start), ...turnOrder.slice(0, start)];
  return {
    ...game,
    status: 'playing',
    currentHole: hio.hole,
    activeBall: hio.ball,
    activeOnTee: true,
    upNext: after.filter((ball) => ball !== hio.ball && (holeOf(ball)?.finish ?? null) === null),
    turnOrder,
    scores: game.scores.map((score) =>
      score.ball !== hio.ball
        ? score
        : {
            ...score,
            holes: score.holes.map((h) =>
              h.hole === hio.hole ? { ...h, finish: null, counted: false } : h,
            ),
          },
    ),
  };
}

export interface MomentContent {
  ball: BallId;
  /** The ball's seat on the dial. */
  seat: number;
  print: string;
  fill: string;
  aceLine: string;
  announcement: string;
}

export function momentContent(
  game: GameState,
  round: Round,
  hio: HoleInOne,
  kind: MomentKind,
): MomentContent {
  const seat = Math.max(
    0,
    round.balls.findIndex((b) => b.id === hio.ball),
  );
  const ball = round.balls[seat];
  const name = game.players.find((p) => p.ball === hio.ball)?.name ?? ball?.colorName ?? '';
  const colors = colorsOf(ball?.colorName ?? '');
  const aceLine = `${name} aced hole ${hio.hole}`;
  return {
    ball: hio.ball,
    seat,
    print: colors.print,
    fill: colors.fill,
    aceLine,
    announcement:
      kind === 'coupon'
        ? `${HIO_COPY.title} ${aceLine}. A free drink, on the house.`
        : `${HIO_COPY.title} ${aceLine}`,
  };
}

const keyOf = (hio: HoleInOne) => `${hio.ball}@${hio.hole}`;

/** New holes in one, marked seen: a fix that takes one away and back never replays it. */
export function unseenHolesInOne(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne[] {
  const fresh = holesInOne.filter((hio) => !seen.has(keyOf(hio)));
  for (const hio of fresh) seen.add(keyOf(hio));
  return fresh;
}

// Not marked seen: the turn is held in the very render it arrives in, so the dial never sees the
// turn pass and come back.
export function firstUnseen(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne | null {
  return holesInOne.find((hio) => !seen.has(keyOf(hio))) ?? null;
}

/**
 * One update finished several turns and ended the round (a phone catching up): its holes in one
 * are skipped, as Results is next.
 */
export function finishedAtOnce(before: GameState, after: GameState): boolean {
  return after.status === 'ended' && turnsDone(after) - turnsDone(before) > 1;
}

function turnsDone(game: GameState): number {
  return game.scores.reduce((n, s) => n + s.holes.filter((h) => h.finish !== null).length, 0);
}

/** waiting: its ball still settling on the dial; passed: the turn moved on, finishing. */
type MomentStage = 'waiting' | 'playing' | 'passed';

interface QueuedMoment {
  id: number;
  hio: HoleInOne;
  kind: MomentKind;
}

interface Moments {
  current: (QueuedMoment & { stage: MomentStage }) | null;
  queue: QueuedMoment[];
  nextId: number;
}

type MomentsAction =
  | { type: 'found'; found: readonly { hio: HoleInOne; kind: MomentKind }[] }
  | { type: 'started' | 'passed' | 'ended'; id: number }
  /** A page came over the round: what has not started never plays. */
  | { type: 'covered' };

export function emptyMoments(): Moments {
  return { current: null, queue: [], nextId: 1 };
}

export function moments(state: Moments, action: MomentsAction): Moments {
  if (action.type === 'found') {
    if (action.found.length === 0) return state;
    let nextId = state.nextId;
    const queue = [...state.queue, ...action.found.map((m) => ({ ...m, id: nextId++ }))];
    if (state.current) return { ...state, queue, nextId };
    const [first, ...rest] = queue;
    return { current: { ...first, stage: 'waiting' }, queue: rest, nextId };
  }
  const { current } = state;
  if (action.type === 'covered') {
    if (current?.stage === 'waiting') return { ...state, current: null, queue: [] };
    return state.queue.length > 0 ? { ...state, queue: [] } : state;
  }
  if (!current || current.id !== action.id) return state;
  if (action.type === 'started') return { ...state, current: { ...current, stage: 'playing' } };
  if (action.type === 'passed') return { ...state, current: { ...current, stage: 'passed' } };
  const [next, ...rest] = state.queue;
  return { ...state, current: next ? { ...next, stage: 'waiting' } : null, queue: rest };
}

/** The hole in one the turn is held on: the current moment's until it passes, then the next's. */
export function heldHoleInOne(state: Moments): HoleInOne | null {
  const { current } = state;
  if (!current) return null;
  if (current.stage !== 'passed') return current.hio;
  return state.queue[0]?.hio ?? null;
}

export function momentsBusy(state: Moments): boolean {
  return state.current !== null || state.queue.length > 0;
}
