// What the Hole in one moment shows, and when, worked out from the game state. Pure: nothing here
// counts anything (the game decides what a hole in one is and who has the coupon); this picks the
// kind of moment, holds the turn on screen while it plays, words it, and queues one after another.

import type { BallId, GameState, HoleInOne, HoleScore, Round } from '@/domain';
import { colorsOf } from '@/screens/round/round-view';
import type { VenueFeatures } from '@/venue/types';

import type { MomentKind } from './moment-plan';

export const HIO_COPY = {
  title: 'Hole in one!',
  /** The ticket: "ON THE HOUSE", the prize, "Use it today". */
  onTheHouse: 'On the house',
  prize: 'Free drink',
  useIt: 'Use it today',
  sub: 'On the house. Order it now, or later from the Order tab.',
  order: 'Order your drink',
  keepPlaying: 'Keep playing',
} as const;

/**
 * The coupon moment for the hole in one that earned the round its coupon (while the venue has the
 * coupon and nobody has used it yet); any other is a later one.
 */
export function momentKind(
  game: GameState,
  hio: HoleInOne,
  features: Pick<VenueFeatures, 'coupon'>,
): MomentKind {
  const { coupon } = game;
  const earned = coupon !== null && coupon.ball === hio.ball && coupon.hole === hio.hole;
  return features.coupon && earned && !coupon.redeemed ? 'coupon' : 'later';
}

/**
 * The coupon waits in the Order tab (a dot on its icon) from the round's first hole in one until a
 * phone uses it. Only where the venue has the coupon, and Order to use it in.
 */
export function couponWaiting(
  game: GameState,
  features: Pick<VenueFeatures, 'coupon' | 'order'>,
): boolean {
  return features.coupon && features.order && game.coupon !== null && !game.coupon.redeemed;
}

/**
 * The game as the screen shows it while a hole in one's moment plays: the turn stays on the ball
 * that holed (its 1 on it, its row the live one) on that hole, until the moment lets it go; the
 * walkthrough passes the turn only once its moment is done. Everything else goes on (other
 * players' strokes on the hole, names), so nothing is lost when the turn moves on.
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
  hole: number;
  /** The ball's seat on the dial (its place in the group). */
  seat: number;
  name: string;
  /** What its print shows: a hole in one is 1. */
  glyph: string;
  /** The logo colour on the ball (the coupon's stub) and its lighter fill (the ripples). */
  print: string;
  fill: string;
  /** Under a later one's title. */
  aceLine: string;
  /** What VoiceOver says as it starts. */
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
    hole: hio.hole,
    seat,
    name,
    glyph: '1',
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

/**
 * The holes in one not seen before, each only once: a fix that takes one away and back does not
 * play it again. Adds what it returns to `seen`.
 */
export function unseenHolesInOne(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne[] {
  const fresh = holesInOne.filter((hio) => !seen.has(keyOf(hio)));
  for (const hio of fresh) seen.add(keyOf(hio));
  return fresh;
}

/**
 * The first hole in one not seen yet, without marking it: the screen holds the turn on it in the
 * very render it arrives in, so the dial never sees the turn pass first and then come back.
 */
export function firstUnseen(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne | null {
  return holesInOne.find((hio) => !seen.has(keyOf(hio))) ?? null;
}

/**
 * The rest of the round came in at once (the dev strip's Finish, or a phone catching up): one
 * update finished more than one turn and ended the round. Its holes in one are seen, not played,
 * as Results is next. A hole in one that ends the round by itself still plays.
 */
export function finishedAtOnce(before: GameState, after: GameState): boolean {
  return after.status === 'ended' && turnsDone(after) - turnsDone(before) > 1;
}

function turnsDone(game: GameState): number {
  return game.scores.reduce((n, s) => n + s.holes.filter((h) => h.finish !== null).length, 0);
}

// ---------------------------------------------------------------------------------------------
// The queue: one moment at a time.

/**
 * - waiting: its ball is still settling on the dial (rolling in, or tumbling to its 1).
 * - playing: the moment runs; the turn is held on its ball.
 * - passed: the turn has moved on; the moment is finishing (the next ball rolling in).
 */
export type MomentStage = 'waiting' | 'playing' | 'passed';

export interface QueuedMoment {
  id: number;
  hio: HoleInOne;
  kind: MomentKind;
}

export interface Moments {
  current: (QueuedMoment & { stage: MomentStage }) | null;
  queue: QueuedMoment[];
  nextId: number;
}

export type MomentsAction =
  | { type: 'found'; found: readonly { hio: HoleInOne; kind: MomentKind }[] }
  | { type: 'started' | 'passed' | 'ended'; id: number };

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
  if (!current || current.id !== action.id) return state;
  if (action.type === 'started') return { ...state, current: { ...current, stage: 'playing' } };
  if (action.type === 'passed') return { ...state, current: { ...current, stage: 'passed' } };
  const [next, ...rest] = state.queue;
  return { ...state, current: next ? { ...next, stage: 'waiting' } : null, queue: rest };
}

/**
 * The hole in one the screen holds the turn on: the current moment's until it passes, then the
 * next one's (its ball rolls in as the live ball).
 */
export function heldHoleInOne(state: Moments): HoleInOne | null {
  const { current } = state;
  if (!current) return null;
  if (current.stage !== 'passed') return current.hio;
  return state.queue[0]?.hio ?? null;
}

/** A moment is playing or waiting: Results waits for it. */
export function momentsBusy(state: Moments): boolean {
  return state.current !== null || state.queue.length > 0;
}
