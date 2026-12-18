import { t } from '@/copy';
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

export function momentKind(
  game: GameState,
  hio: HoleInOne,
  features: Pick<VenueFeatures, 'coupon'>,
): MomentKind {
  const { coupon } = game;
  const earned = coupon !== null && coupon.ball === hio.ball && coupon.hole === hio.hole;
  return features.coupon && earned && !coupon.redeemed ? 'coupon' : 'later';
}

export function holdTurn(game: GameState, round: Round, hio: HoleInOne): GameState {
  const firstHole = round.course.holes[0]?.number;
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
  const words = t().round.holeInOne;
  const aceLine = words.aceLine(name, hio.hole);
  return {
    ball: hio.ball,
    seat,
    print: colors.print,
    fill: colors.fill,
    aceLine,
    announcement: words.said(aceLine, kind === 'coupon'),
  };
}

const keyOf = (hio: HoleInOne) => `${hio.ball}@${hio.hole}`;

export function unseenHolesInOne(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne[] {
  const fresh = holesInOne.filter((hio) => !seen.has(keyOf(hio)));
  for (const hio of fresh) seen.add(keyOf(hio));
  return fresh;
}

// Not marked seen: the turn is held in the render it arrives in, so the dial never sees it pass.
export function firstUnseen(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne | null {
  return holesInOne.find((hio) => !seen.has(keyOf(hio))) ?? null;
}

export function lastUnseen(seen: Set<string>, holesInOne: readonly HoleInOne[]): HoleInOne | null {
  return holesInOne.filter((hio) => !seen.has(keyOf(hio))).at(-1) ?? null;
}

export function missedPlays(game: GameState, missed: HoleInOne): boolean {
  const latest = game.holesInOne.at(-1);
  if (!latest || keyOf(latest) !== keyOf(missed) || game.status !== 'playing') return false;
  return game.currentHole === missed.hole || !holeStarted(game);
}

function holeStarted(game: GameState): boolean {
  if (game.activeOnTee) return true;
  return game.scores.some((s) =>
    s.holes.some((h) => h.hole === game.currentHole && (h.strokes > 0 || h.finish !== null)),
  );
}

export function finishedAtOnce(before: GameState, after: GameState): boolean {
  return after.status === 'ended' && turnsDone(after) - turnsDone(before) > 1;
}

function turnsDone(game: GameState): number {
  return game.scores.reduce((n, s) => n + s.holes.filter((h) => h.finish !== null).length, 0);
}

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
  missed: HoleInOne | null;
}

type Found = readonly { hio: HoleInOne; kind: MomentKind }[];

type MomentsAction =
  | { type: 'found'; found: Found }
  | { type: 'started' | 'passed' | 'ended'; id: number }
  | { type: 'covered' }
  | { type: 'missed'; hio: HoleInOne }
  | { type: 'back'; kind: MomentKind | null }
  | { type: 'caughtUp' };

export function emptyMoments(): Moments {
  return { current: null, queue: [], nextId: 1, missed: null };
}

function queued(state: Moments, found: Found): Moments {
  if (found.length === 0) return state;
  let nextId = state.nextId;
  const queue = [...state.queue, ...found.map((m) => ({ ...m, id: nextId++ }))];
  if (state.current) return { ...state, queue, nextId };
  const [first, ...rest] = queue;
  return { ...state, current: { ...first, stage: 'waiting' }, queue: rest, nextId };
}

export function moments(state: Moments, action: MomentsAction): Moments {
  if (action.type === 'found') return queued(state, action.found);
  if (action.type === 'missed') return { ...state, missed: action.hio };
  if (action.type === 'caughtUp') return state.missed ? { ...state, missed: null } : state;
  if (action.type === 'back') {
    const { missed } = state;
    if (!missed) return state;
    const found = action.kind ? [{ hio: missed, kind: action.kind }] : [];
    return queued({ ...state, missed: null }, found);
  }
  const { current } = state;
  if (action.type === 'covered') {
    const dropped = current?.stage === 'waiting' ? [current, ...state.queue] : state.queue;
    const last = dropped.at(-1);
    if (!last) return state;
    const kept = current?.stage === 'waiting' ? null : current;
    return { ...state, current: kept, queue: [], missed: last.hio };
  }
  if (!current || current.id !== action.id) return state;
  if (action.type === 'started') return { ...state, current: { ...current, stage: 'playing' } };
  if (action.type === 'passed') return { ...state, current: { ...current, stage: 'passed' } };
  const [next, ...rest] = state.queue;
  return { ...state, current: next ? { ...next, stage: 'waiting' } : null, queue: rest };
}

export function heldHoleInOne(state: Moments): HoleInOne | null {
  const { current } = state;
  if (!current) return null;
  if (current.stage !== 'passed') return current.hio;
  return state.queue[0]?.hio ?? null;
}

export function couponBadge(couponWaits: boolean, state: Moments, dropped: number | null): boolean {
  const { current, queue } = state;
  const inFlight =
    (current?.kind === 'coupon' && dropped !== current.id) ||
    queue.some((m) => m.kind === 'coupon');
  return couponWaits && !inFlight;
}

export function momentsBusy(state: Moments): boolean {
  return state.current !== null || state.queue.length > 0;
}
