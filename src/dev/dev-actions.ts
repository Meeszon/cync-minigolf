// Shared by the panel and the strip, so both behave the same.

import { router } from 'expo-router';

import { gameState, type CourseId } from '@/domain';

import { roundStore } from '@/round/app-round';
import type { HoleCount, SensorEvent } from '@/round/simulator';
import { useVenueStore } from '@/venue/venue-store';

import { simulatorControls } from './fake-controls';
import { namesToFill, seatToTake, type StripScreen } from './strip-plan';
import { courseTee, liveStrokes } from './turn-controls';

/** Wait after rejoining before the holing is sent, so the remounted round screen sees it. */
const REPLAY_DELAY_MS = 900;

const store = () => roundStore.getState();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function sense(events: readonly SensorEvent[]) {
  for (const event of events) simulatorControls.sense(event);
}

interface NewRound {
  ballCount: number;
  holes: HoleCount;
}

export async function joinNewRound(setup: NewRound) {
  await store().leave();
  const round = simulatorControls.startRound(setup);
  await store().join(round.joinCode);
}

/** Starts a round without joining it, to join by its code; returns that code. */
export async function startRoundOnly(setup: NewRound): Promise<string> {
  await store().leave();
  return simulatorControls.startRound(setup).joinCode;
}

export async function resetRound() {
  await store().leave();
  simulatorControls.reset();
}

export function fixLastHole(
  ball: string,
  previous: { hole: number; strokes: number },
  cap: number,
) {
  void store().fixScore(previous.hole, ball, Math.min(cap, previous.strokes + 1));
}

/** On restores the venue's own setting; off overrides it. */
export function setCouponFeature(on: boolean) {
  useVenueStore.getState().setFeatureOverride('coupon', on ? undefined : false);
}

let replaying: ReturnType<typeof setTimeout> | null = null;

/** Rewinds to just before the last hole in one and replays it; later turns are dropped. */
export async function replayLastHoleInOne(): Promise<boolean> {
  if (replaying) return false;
  const holing = simulatorControls.rewindLastHoleInOne();
  const code = simulatorControls.getStatus()?.joinCode;
  if (!holing || !code) return false;
  const wasIn = store().joinStatus === 'joined';
  if (wasIn) await store().join(code);
  replaying = setTimeout(
    () => {
      replaying = null;
      simulatorControls.sense(holing);
    },
    wasIn ? REPLAY_DELAY_MS : 0,
  );
  return true;
}

/** A ball put down on `course`'s tee: the round moves to that course, as it would on site. */
export function courseTeeEvents(course: CourseId): SensorEvent[] {
  const { round, events, rules } = store();
  return round ? courseTee(gameState(round, events, rules, course), round, course) : [];
}

/** The round screen plays no moment until the first tee landing is over. */
const LANDING_MS = 2200;
const BACK_MS = 500;
const PICK_MS = 700;

let couponBusy = false;

/** Forces a coupon hole in one on the live ball: takes back any earlier coupon, starts the
 * round if needed and fixes the live hole to 0 strokes first. */
export async function couponHoleInOne(): Promise<boolean> {
  if (couponBusy || replaying) return false;
  couponBusy = true;
  try {
    setCouponFeature(true);
    const code = simulatorControls.getStatus()?.joinCode;
    if (!code) return false;
    let settle = 0;
    if (simulatorControls.takeBackCoupon() && store().joinStatus === 'joined') {
      await store().join(code);
      settle = REPLAY_DELAY_MS;
    }
    const tee = turnTee();
    if (tee.length > 0) {
      sense(tee);
      settle = Math.max(settle, LANDING_MS);
    }
    await wait(settle);
    const now = store().game;
    const ball = now?.activeBall;
    const hole = now?.currentHole;
    if (!now || !ball || hole == null || now.status !== 'playing') return false;
    if (liveStrokes(now) > 0) await store().fixScore(hole, ball, 0);
    simulatorControls.sense({ type: 'ballHoled', hole, ball });
    return true;
  } finally {
    couponBusy = false;
  }
}

/** Closes the panel first: a moment made under it would play out unseen. */
export async function senseFromPanel(events: readonly SensorEvent[]) {
  router.back();
  await wait(BACK_MS);
  sense(events);
}

/** The first ball on tee 1 before the round, or the up ball the app waits for. */
function turnTee(): SensorEvent[] {
  const { round, game } = store();
  if (!round || !game) return [];
  if (game.status === 'notStarted') {
    return [{ type: 'ballAtTee', hole: round.course.holes[0].number, ball: round.balls[0].id }];
  }
  const { status, activeBall: ball, activeOnTee, currentHole: hole } = game;
  if (status !== 'playing' || activeOnTee || ball === null || hole === null) return [];
  return [{ type: 'ballAtTee', hole, ball }];
}

/** Claims and names this phone's ball, then goes on to the round. */
export async function skipToRound(): Promise<boolean> {
  const { game, claimedBall } = store();
  if (!game) return false;
  const ball = seatToTake(game.players, claimedBall);
  if (!ball) return false;
  if (!claimedBall && !(await store().claimBall(ball)).ok) return false;
  const player = store().game?.players.find((p) => p.ball === ball);
  if (player && !player.named) {
    const name = namesToFill(store().game?.players ?? []).find((n) => n.ball === ball)?.name;
    if (name) await store().nameBall(ball, name);
  }
  await store().setEnteredRound(true);
  router.push('/round');
  return true;
}

/** Names the unnamed balls this phone may name (its own and the open seats). */
export function fillNames() {
  const { game, claimedBall } = store();
  if (!game) return;
  const mine = game.players.filter((p) => !p.claimed || p.ball === claimedBall);
  for (const { ball, name } of namesToFill(game.players)) {
    if (mine.some((p) => p.ball === ball)) void store().nameBall(ball, name);
  }
}

async function joinFrom(here: StripScreen, setup: NewRound) {
  if (here !== 'join') {
    router.dismissTo('/');
    await wait(BACK_MS);
  }
  await joinNewRound(setup);
}

export async function freshRound(here: StripScreen, setup: NewRound, toRound = false) {
  await joinFrom(here, setup);
  if (toRound) setTimeout(() => void skipToRound(), PICK_MS);
}

const ON_ROUND_MS = 400;

export async function finishedRound(here: StripScreen, setup: NewRound) {
  await joinFrom(here, setup);
  await wait(PICK_MS);
  if (!(await skipToRound())) return;
  setTimeout(() => simulatorControls.playToEnd(), ON_ROUND_MS);
}

export function backToJoin() {
  router.dismissTo('/');
  setTimeout(() => void store().leave(), BACK_MS);
}
