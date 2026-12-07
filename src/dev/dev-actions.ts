// DEV TOOL: what the dev panel and the dev strip do to the simulated round. One place, so both
// behave the same.

import { router } from 'expo-router';

import { roundStore, simulatorControls } from '@/round/app-round';
import type { SensorEvent } from '@/round/simulator';
import { useVenueStore } from '@/venue/venue-store';

import { namesToFill, seatToTake, type StripScreen } from './strip-plan';
import { liveStrokes } from './turn-controls';

/**
 * After Replay takes the round back and the app joins it again, the hole in one is sent this much
 * later: the round screen has come back (a new screen, which has not seen it) and its dial is
 * still.
 */
export const REPLAY_DELAY_MS = 900;

const store = () => roundStore.getState();

/** Sensor events by hand, in order. */
export function sense(events: readonly SensorEvent[]) {
  for (const event of events) simulatorControls.sense(event);
}

/** A fresh simulated round with this many balls, and this phone joins it. */
export async function joinNewRound(ballCount: number) {
  await store().leave();
  const round = simulatorControls.startRound({ ballCount });
  await store().join(round.joinCode);
}

/** A round to join from Join a round: its code shows in the panel, the app stays out of it. */
export async function startRoundOnly(ballCount: number) {
  await store().leave();
  simulatorControls.startRound({ ballCount });
}

/** Leaves the round and forgets the simulated one. */
export async function resetRound() {
  await store().leave();
  simulatorControls.reset();
}

/** One more stroke on the live ball's last earlier hole (up to the cap). */
export function fixLastHole(
  ball: string,
  previous: { hole: number; strokes: number },
  cap: number,
) {
  void store().fixScore(previous.hole, ball, Math.min(cap, previous.strokes + 1));
}

/** The venue's coupon feature on (its own setting) or off (a dev override). */
export function setCouponFeature(on: boolean) {
  useVenueStore.getState().setFeatureOverride('coupon', on ? undefined : false);
}

let replaying: ReturnType<typeof setTimeout> | null = null;

/**
 * Plays the last hole in one again: the simulator takes the round back to just before it, this
 * phone joins that round again (the round screen starts over, so it has not seen it), and the
 * holing is sent once the screen is back. Whatever came after the hole in one is gone.
 */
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

/** The first ball's landing on the first tee (the round screen plays no moment until it is over). */
const LANDING_MS = 2200;
/** After Back to Join a round, before a new round is joined (Join is in front again). */
const BACK_MS = 500;
/** After a new round is joined from Join, before the strip goes on from Pick your ball. */
const PICK_MS = 700;

let couponBusy = false;

/**
 * Coupon hole in one: the coupon moment on the live ball now, whatever the round has had. The
 * coupon feature goes on; a coupon given before is taken back (the round comes back fresh, see
 * `takeBackCoupon`); a round not started starts (and the hole in one waits for the landing); a
 * live ball with strokes goes back to 0 (a fix) first, so its holing is a hole in one.
 */
export async function couponHoleInOne(): Promise<boolean> {
  if (couponBusy || replaying) return false;
  couponBusy = true;
  try {
    setCouponFeature(true);
    const code = simulatorControls.getStatus()?.joinCode;
    if (!code) return false;
    let wait = 0;
    if (simulatorControls.takeBackCoupon() && store().joinStatus === 'joined') {
      await store().join(code);
      wait = REPLAY_DELAY_MS;
    }
    const game = store().game;
    if (game?.status === 'notStarted') {
      sense(turnTee());
      wait = Math.max(wait, LANDING_MS);
    }
    await new Promise((resolve) => setTimeout(resolve, wait));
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

/** Ball on tee 1, for the round in the store (none once it has started). */
function turnTee(): SensorEvent[] {
  const { round, game } = store();
  if (!round || game?.status !== 'notStarted') return [];
  return [{ type: 'ballAtTee', hole: round.course.holes[0].number, ball: round.balls[0].id }];
}

/**
 * Pick your ball, Your name and Your group done at once: this phone takes its ball (the one it
 * has, else the first open seat), names it if nobody has, and goes on to the round.
 */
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

/** Names every ball nobody has named that this phone may name (its own and the open seats). */
export function fillNames() {
  const { game, claimedBall } = store();
  if (!game) return;
  const mine = game.players.filter((p) => !p.claimed || p.ball === claimedBall);
  for (const { ball, name } of namesToFill(game.players)) {
    if (mine.some((p) => p.ball === ball)) void store().nameBall(ball, name);
  }
}

/**
 * A new simulated round from any screen: back to Join a round first (unless there), then this
 * phone joins it, and Join goes on to Pick your ball. `toRound`: then straight on to the round.
 */
export async function freshRound(here: StripScreen, ballCount: number, toRound = false) {
  if (here !== 'join') {
    router.dismissTo('/');
    await new Promise((resolve) => setTimeout(resolve, BACK_MS));
  }
  await joinNewRound(ballCount);
  if (toRound) setTimeout(() => void skipToRound(), PICK_MS);
}

/** After the strip has gone on to the round, before the rest of the round is played. */
const ON_ROUND_MS = 400;

/**
 * Results fast: a new round with this many balls, joined, named and on the round screen, then
 * every turn left played at once. The round screen goes on to Results (900 ms after the end).
 */
export async function finishedRound(here: StripScreen, ballCount: number) {
  if (here !== 'join') {
    router.dismissTo('/');
    await new Promise((resolve) => setTimeout(resolve, BACK_MS));
  }
  await joinNewRound(ballCount);
  await new Promise((resolve) => setTimeout(resolve, PICK_MS));
  if (!(await skipToRound())) return;
  setTimeout(() => simulatorControls.playToEnd(), ON_ROUND_MS);
}

/** Joins the simulated round again by its code (from Join a round). */
export async function rejoinRound(): Promise<boolean> {
  const code = simulatorControls.getStatus()?.joinCode;
  if (!code) return false;
  return (await store().join(code)) === 'joined';
}

/** Back to Join a round, leaving the round once Join is in front. */
export function backToJoin() {
  router.dismissTo('/');
  setTimeout(() => void store().leave(), BACK_MS);
}
