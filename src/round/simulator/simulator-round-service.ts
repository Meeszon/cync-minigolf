// The simulator: a round service that lives on the device. It plays a believable round by itself
// (autoplay), simulates other phones joining, and takes what this phone sends, all through the
// same RoundService interface the real backend will implement. The dev panel drives it.

import { gameState, type BallId, type GameState, type Round, type RoundEvent } from '@/domain';

import type {
  JoinResult,
  PhoneId,
  RoundListener,
  RoundService,
  RoundSession,
  SendResult,
} from '../round-service';
import { systemScheduler, type Scheduler } from '../scheduler';
import type { KeyValueStorage } from '../storage';
import {
  PLAYER_NAMES,
  autoplayScript,
  simulatedRound,
  type AutoplayStep,
  type SensorEvent,
} from './autoplay';
import { simulatedField } from './score-field';

export type AutoplaySpeed = 1 | 5 | 20;
export const AUTOPLAY_SPEEDS: readonly AutoplaySpeed[] = [1, 5, 20];

/** How the round service ends a round. Both reach the app as `roundEnded`. */
export type RoundEnding = 'ballsReturned' | 'desk';

/** What the dev panel shows about the simulated round. */
export interface SimulatorStatus {
  joinCode: string;
  seed: number;
  ballCount: number;
  speed: AutoplaySpeed;
  /** Autoplay is running (not paused). */
  playing: boolean;
  stepsDone: number;
  stepsTotal: number;
  eventCount: number;
  /** Nothing more will happen: the round ended or autoplay ran out of steps. */
  finished: boolean;
  endedBy: RoundEnding | null;
  /** The next ball a phone tries to claim goes to a simulated phone first (stealNextClaim). */
  stealArmed: boolean;
  /** The round's coupon: none earned yet, waiting to be used, or used. */
  coupon: 'none' | 'waiting' | 'redeemed';
}

export interface SimulatorOptions {
  /** Time; tests pass a manual one. */
  scheduler?: Scheduler;
  /** Keeps the simulated round across relaunches, as the backend would. */
  storage?: KeyValueStorage;
  /** The cap autoplay plays capped holes to. */
  strokeCap?: number;
}

interface Simulation {
  seed: number;
  ballCount: number;
  round: Round;
  script: AutoplayStep[];
  events: RoundEvent[];
  stepsDone: number;
  /** Which phone claimed which ball. */
  claims: Map<BallId, PhoneId>;
  speed: AutoplaySpeed;
  playing: boolean;
  endedBy: RoundEnding | null;
  listeners: Set<RoundListener>;
}

interface SavedSimulation {
  version: 1;
  seed: number;
  ballCount: number;
  events: RoundEvent[];
  stepsDone: number;
  claims: [BallId, PhoneId][];
  speed: AutoplaySpeed;
  playing: boolean;
  endedBy: RoundEnding | null;
}

const STORAGE_KEY = 'simulator.round';
const SIMULATED_PHONE = 'simulated-phone-';

export class SimulatorRoundService implements RoundService {
  /** Resolves once a round saved before a relaunch is back. */
  readonly ready: Promise<void>;

  private readonly scheduler: Scheduler;
  private readonly storage: KeyValueStorage | null;
  private readonly strokeCap: number;
  private sim: Simulation | null = null;
  /** A round was started or reset before the saved one came back: the saved one is stale. */
  private touched = false;
  private timer: { cancel: () => void; dueAt: number } | null = null;
  /** Time left (at 1×) of the step that was waiting when autoplay paused. */
  private pausedRemaining: number | null = null;
  private saving: Promise<void> = Promise.resolve();
  private status: SimulatorStatus | null = null;
  /** See stealNextClaim. */
  private stealArmed = false;
  private readonly statusListeners = new Set<() => void>();

  constructor(options: SimulatorOptions = {}) {
    this.scheduler = options.scheduler ?? systemScheduler;
    this.storage = options.storage ?? null;
    this.strokeCap = options.strokeCap ?? 9;
    this.ready = this.restore();
  }

  // -------------------------------------------------------------------------------------------
  // RoundService

  async join(code: string, phone: PhoneId): Promise<JoinResult> {
    await this.ready;
    const sim = this.sim;
    if (!sim || code.trim() !== sim.round.joinCode) return { ok: false, reason: 'wrongCode' };
    const claimed = [...sim.claims].find(([, by]) => by === phone);
    return { ok: true, session: this.session(sim, phone), claimedBall: claimed?.[0] ?? null };
  }

  // -------------------------------------------------------------------------------------------
  // Dev controls

  /** Starts a new simulated round in place of any other. Autoplay waits, paused. */
  startRound(options: { seed?: number; ballCount?: number } = {}): Round {
    const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
    this.clear();
    this.sim = this.build(seed, options.ballCount ?? 4);
    this.changed();
    return this.sim.round;
  }

  /** Runs autoplay at this speed. */
  play(speed: AutoplaySpeed) {
    const sim = this.sim;
    if (!sim) return;
    const remaining = this.stopTimer() ?? this.pausedRemaining;
    sim.speed = speed;
    sim.playing = !this.isFinished(sim);
    this.pausedRemaining = remaining;
    this.scheduleNext();
    this.changed();
  }

  pause() {
    const sim = this.sim;
    if (!sim) return;
    const remaining = this.stopTimer();
    if (remaining !== null) this.pausedRemaining = remaining;
    sim.playing = false;
    this.changed();
  }

  /** Runs the next autoplay step now. Returns false when there is none. */
  step(): boolean {
    const sim = this.sim;
    if (!sim) return false;
    this.skipPlayed(sim);
    if (this.isFinished(sim)) return false;
    this.stopTimer();
    this.pausedRemaining = null;
    this.runStep(sim);
    this.scheduleNext();
    return true;
  }

  /**
   * Another phone joins: it claims the first open seat nobody has typed a name for (else the
   * first open seat; or `ball`, if that one is open) and names its player. Returns the ball, or
   * null when there is no open seat for it.
   */
  simulatePhoneJoin(name?: string, ball?: BallId): BallId | null {
    const sim = this.sim;
    if (!sim) return null;
    const named = new Map<BallId, string>();
    for (const e of sim.events) if (e.type === 'playerNamed') named.set(e.ball, e.name);
    const open = sim.round.balls.filter(
      (b) => !sim.claims.has(b.id) && (ball === undefined || b.id === ball),
    );
    const seat = open.find((b) => !named.get(b.id)) ?? open[0];
    if (!seat) return null;
    const used = new Set(sim.events.flatMap((e) => (e.type === 'playerNamed' ? [e.name] : [])));
    const phoneName = name ?? PLAYER_NAMES.find((n) => !used.has(n)) ?? seat.colorName;
    sim.claims.set(seat.id, `${SIMULATED_PHONE}${sim.claims.size + 1}`);
    this.emit(sim, { type: 'playerJoined', ball: seat.id });
    this.emit(sim, { type: 'playerNamed', ball: seat.id, name: phoneName });
    return seat.id;
  }

  /**
   * Arms a race: the next time a phone claims an open ball, a simulated phone gets it first and
   * the claim is turned down (`ballTaken`), as when two phones pick the same ball at once.
   */
  stealNextClaim(armed = true) {
    this.stealArmed = armed;
    this.changed();
  }

  /**
   * A sensor event now, outside autoplay: stroke or hole a ball, put a ball on a tee (the dev
   * panel). Autoplay carries on with its own script; pause it first to play by hand.
   */
  sense(event: SensorEvent) {
    const sim = this.sim;
    if (!sim || sim.endedBy) return;
    this.emit(sim, event);
  }

  /**
   * Another phone uses the round's coupon (its Order checkout, M2), as the dev panel's stand-in.
   * Returns false when there is no coupon to use (none earned, or used already).
   */
  redeemCouponElsewhere(): boolean {
    const sim = this.sim;
    if (!sim || this.couponOf(sim) !== 'waiting') return false;
    this.emit(sim, { type: 'couponRedeemed' });
    return true;
  }

  /**
   * Plays every turn but the round's last by hand (two strokes each), starting the round if it has
   * not started: the dev panel's way to a hole in one that ends the round. Returns false when the
   * round is over or already on its last turn.
   */
  playToLastTurn(): boolean {
    return this.playTurnsWhile(
      (game, last) => !(game.currentHole === last && game.upNext.length === 0),
    );
  }

  /** DEV TOOL: plays the rest of the round at once; the balls are not returned. */
  playToEnd(): boolean {
    const sim = this.sim;
    if (!sim || sim.endedBy || this.game(sim).status === 'ended') return false;
    this.stopTimer();
    this.pausedRemaining = null;
    sim.playing = false;
    for (;;) {
      this.skipPlayed(sim);
      if (this.isFinished(sim) || this.game(sim).status === 'ended') break;
      if (sim.script[sim.stepsDone].kind === 'ballsReturned') break;
      this.runStep(sim);
    }
    // The script ran out first (turns played by hand left it behind): finish by hand.
    if (this.game(sim).status !== 'ended') this.playTurnsWhile(() => true);
    this.changed();
    return true;
  }

  /**
   * DEV TOOL (the dev strip's Next hole): plays every turn left on the hole being played by hand
   * (two strokes each), starting the round if it has not started, so the next hole is up. On the
   * last hole it stops before the round's last turn, as playToLastTurn does. Returns false when
   * there was nothing to play.
   */
  playToNextHole(): boolean {
    let hole: number | null = null;
    return this.playTurnsWhile((game, last) => {
      hole ??= game.currentHole;
      if (game.currentHole === last && game.upNext.length === 0) return false;
      return game.currentHole === hole;
    });
  }

  /**
   * Plays turns by hand (stroke, stroke, holed) while `more` says so, after putting the first ball
   * on the first tee if the round has not started. `last` is the course's last hole.
   */
  private playTurnsWhile(more: (game: GameState, last: number | undefined) => boolean): boolean {
    const sim = this.sim;
    if (!sim || sim.endedBy) return false;
    const holes = sim.round.course.holes;
    const last = holes[holes.length - 1]?.number;
    let played = false;
    let game = this.game(sim);
    if (game.status === 'notStarted' && holes[0]) {
      this.emit(sim, { type: 'ballAtTee', hole: holes[0].number, ball: sim.round.balls[0].id });
      played = true;
      game = this.game(sim);
    }
    while (game.status === 'playing' && game.activeBall && game.currentHole !== null) {
      if (!more(game, last)) break;
      const turn = { hole: game.currentHole, ball: game.activeBall };
      this.emit(sim, { type: 'stroke', ...turn });
      this.emit(sim, { type: 'stroke', ...turn });
      this.emit(sim, { type: 'ballHoled', ...turn });
      played = true;
      game = this.game(sim);
    }
    return played;
  }

  /**
   * DEV TOOL (the dev strip's Replay): takes the round back to just before its last hole in one,
   * so it can be played again. Everything from that holing on is dropped (later strokes, a coupon
   * used, the round's end) and autoplay pauses. The round comes back as a new round object with
   * the same code and seed: phones must join again (their sessions go quiet), and the screen they
   * show it on starts fresh. Returns the holing to send again with `sense`, or null when the round
   * has no hole in one.
   */
  rewindLastHoleInOne(): SensorEvent | null {
    const sim = this.sim;
    if (!sim) return null;
    const last = this.game(sim).holesInOne.at(-1);
    if (!last) return null;
    const at = sim.events.findLastIndex(
      (e) => e.type === 'ballHoled' && e.ball === last.ball && e.hole === last.hole,
    );
    if (at < 0) return null;
    this.replaceRound(sim, sim.events.slice(0, at));
    return { type: 'ballHoled', hole: last.hole, ball: last.ball };
  }

  /**
   * DEV TOOL (the dev strip's Coupon hole in one): takes the round's coupon back, so the next hole
   * in one earns it again and plays the coupon moment. Every hole in one so far becomes a hole in
   * two (two strokes before its holing), and a coupon used is forgotten. Like Replay, the round comes
   * back as a new round object: phones must join again. Returns false when no coupon was given.
   */
  takeBackCoupon(): boolean {
    const sim = this.sim;
    if (!sim || this.couponOf(sim) === 'none') return false;
    const aces = new Set(this.game(sim).holesInOne.map((h) => `${h.ball}:${h.hole}`));
    const events: DistributiveOmit<RoundEvent, 'seq'>[] = [];
    for (const event of sim.events) {
      if (event.type === 'couponRedeemed') continue;
      if (event.type === 'ballHoled' && aces.delete(`${event.ball}:${event.hole}`)) {
        // A holing after one stroke is that stroke going in (still a hole in one): two strokes.
        events.push({ type: 'stroke', hole: event.hole, ball: event.ball });
        events.push({ type: 'stroke', hole: event.hole, ball: event.ball });
      }
      events.push(event);
    }
    this.replaceRound(
      sim,
      events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
    );
    return true;
  }

  /**
   * Puts a new round object with these events in the simulated round's place: the same seed and
   * code, autoplay where it was but paused, the claims those events still make. The old sessions
   * go quiet.
   */
  private replaceRound(sim: Simulation, events: RoundEvent[]) {
    this.stopTimer();
    this.pausedRemaining = null;
    const held = new Set<BallId>();
    for (const e of events) {
      if (e.type === 'playerJoined') held.add(e.ball);
      else if (e.type === 'playerReleased') held.delete(e.ball);
    }
    const next = this.build(sim.seed, sim.ballCount);
    next.events = events;
    next.stepsDone = sim.stepsDone;
    next.claims = new Map([...sim.claims].filter(([ball]) => held.has(ball)));
    next.speed = sim.speed;
    sim.listeners.clear();
    this.sim = next;
    this.touched = true;
    this.changed();
  }

  private game(sim: Simulation): GameState {
    return gameState(sim.round, sim.events, { strokeCap: this.strokeCap });
  }

  /** The balls are returned, or the desk ends the round by hand. */
  endRound(how: RoundEnding) {
    const sim = this.sim;
    if (!sim || sim.endedBy) return;
    this.stopTimer();
    this.pausedRemaining = null;
    sim.endedBy = how;
    sim.playing = false;
    this.emit(sim, { type: 'roundEnded' });
  }

  /** Forgets the simulated round. Its join code no longer joins. */
  reset() {
    this.clear();
    this.changed();
  }

  /** For the dev panel (useSyncExternalStore): the same object until something changes. */
  getStatus = (): SimulatorStatus | null => this.status;

  subscribeStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  };

  /** Resolves once everything is saved. */
  flush(): Promise<void> {
    return this.saving;
  }

  // -------------------------------------------------------------------------------------------

  private build(seed: number, ballCount: number): Simulation {
    const round = simulatedRound(seed, ballCount);
    return {
      seed,
      ballCount: round.balls.length,
      round,
      script: autoplayScript({ seed, round, strokeCap: this.strokeCap }).steps,
      events: [],
      stepsDone: 0,
      claims: new Map(),
      speed: 1,
      playing: false,
      endedBy: null,
      listeners: new Set(),
    };
  }

  private clear() {
    this.touched = true;
    this.stopTimer();
    this.pausedRemaining = null;
    this.sim?.listeners.clear();
    this.sim = null;
  }

  private session(sim: Simulation, phone: PhoneId): RoundSession {
    const mine = new Set<RoundListener>();
    /** Sends go to this round only while it is the simulator's round. */
    const send = (apply: () => SendResult): Promise<SendResult> =>
      Promise.resolve(this.sim === sim ? apply() : { ok: false, reason: 'unreachable' });
    const hasBall = (ball: BallId) => sim.round.balls.some((b) => b.id === ball);

    return {
      round: sim.round,
      subscribe: (listener) => {
        mine.add(listener);
        sim.listeners.add(listener);
        listener.onConnection?.('connected');
        if (sim.events.length > 0) listener.onEvents([...sim.events]);
        return () => {
          mine.delete(listener);
          sim.listeners.delete(listener);
        };
      },
      claimBall: (ball) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by === phone) return { ok: true };
          if (by !== undefined) return { ok: false, reason: 'ballTaken' };
          // One ball per phone. Switching balls is a later feature.
          if ([...sim.claims.values()].includes(phone)) {
            return { ok: false, reason: 'alreadyClaimed' };
          }
          if (this.stealArmed) {
            this.stealArmed = false;
            this.simulatePhoneJoin(undefined, ball);
            return { ok: false, reason: 'ballTaken' };
          }
          sim.claims.set(ball, phone);
          this.emit(sim, { type: 'playerJoined', ball });
          return { ok: true };
        }),
      releaseBall: (ball) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by === undefined) return { ok: true };
          if (by !== phone) return { ok: false, reason: 'notYourBall' };
          sim.claims.delete(ball);
          this.emit(sim, { type: 'playerReleased', ball });
          return { ok: true };
        }),
      nameBall: (ball, name) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by !== undefined && by !== phone) return { ok: false, reason: 'notYourBall' };
          this.emit(sim, { type: 'playerNamed', ball, name: name.trim() });
          return { ok: true };
        }),
      fixScore: (hole, ball, strokes) =>
        send(() => {
          const holeExists = sim.round.course.holes.some((h) => h.number === hole);
          if (!hasBall(ball) || !holeExists || !Number.isInteger(strokes) || strokes < 0) {
            return { ok: false, reason: 'invalid' };
          }
          this.emit(sim, { type: 'scoreFixed', hole, ball, strokes });
          return { ok: true };
        }),
      redeemCoupon: () =>
        send(() => {
          // Once per round, whichever phone asks first (the real backend checks the same).
          const coupon = this.couponOf(sim);
          if (coupon === 'none') return { ok: false, reason: 'noCoupon' };
          if (coupon === 'redeemed') return { ok: false, reason: 'alreadyRedeemed' };
          this.emit(sim, { type: 'couponRedeemed' });
          return { ok: true };
        }),
      scoreField: () =>
        Promise.resolve(this.sim === sim ? simulatedField(sim.round.course, sim.seed) : null),
      close: () => {
        for (const listener of mine) sim.listeners.delete(listener);
        mine.clear();
      },
    };
  }

  /** Gives the event the next `seq`, logs it and hands it to every listener. */
  private emit(sim: Simulation, event: DistributiveOmit<RoundEvent, 'seq'>) {
    const sequenced = { ...event, seq: sim.events.length + 1 } as RoundEvent;
    sim.events.push(sequenced);
    for (const listener of [...sim.listeners]) listener.onEvents([sequenced]);
    this.changed();
  }

  /** The round's coupon, from its events (the game's own rule: the first hole in one earns it). */
  private couponOf(sim: Simulation): SimulatorStatus['coupon'] {
    const coupon = gameState(sim.round, sim.events, { strokeCap: this.strokeCap }).coupon;
    return coupon === null ? 'none' : coupon.redeemed ? 'redeemed' : 'waiting';
  }

  private isFinished(sim: Simulation) {
    return sim.endedBy !== null || sim.stepsDone >= sim.script.length;
  }

  private runStep(sim: Simulation) {
    const step = sim.script[sim.stepsDone];
    sim.stepsDone += 1;
    if (step.kind === 'event') this.emit(sim, step.event);
    else if (step.kind === 'phoneJoins') this.simulatePhoneJoin(step.name);
    else this.endRound('ballsReturned');
    if (this.isFinished(sim)) sim.playing = false;
    this.changed();
  }

  /**
   * Skips the autoplay steps the round has already moved past. Played by hand (the dev panel and
   * strip: strokes, holes, To the last turn, Next hole), the round gets ahead of the script, and
   * the game ignores the script's events for holes a ball is done with: autoplay seemed to do
   * nothing, for minutes at 1x, until it caught up. It carries on from the first step that counts.
   */
  private skipPlayed(sim: Simulation) {
    let game: GameState | null = null;
    while (sim.stepsDone < sim.script.length) {
      const step = sim.script[sim.stepsDone];
      if (step.kind !== 'event') return;
      game ??= this.game(sim);
      if (!alreadyPlayed(game, step.event)) return;
      sim.stepsDone += 1;
      this.pausedRemaining = null;
    }
  }

  /** Waits for the next step, at the current speed, if autoplay is running. */
  private scheduleNext() {
    const sim = this.sim;
    if (!sim || !sim.playing || this.timer) return;
    this.skipPlayed(sim);
    if (this.isFinished(sim)) {
      sim.playing = false;
      return;
    }
    const base = this.pausedRemaining ?? sim.script[sim.stepsDone].delay;
    this.pausedRemaining = null;
    const ms = base / sim.speed;
    const cancel = this.scheduler.schedule(() => {
      this.timer = null;
      if (this.sim !== sim) return;
      this.runStep(sim);
      this.scheduleNext();
    }, ms);
    this.timer = { cancel, dueAt: this.scheduler.now() + ms };
  }

  /** Cancels the wait. Returns the time it had left, at 1×, or null if none was running. */
  private stopTimer(): number | null {
    const timer = this.timer;
    if (!timer) return null;
    timer.cancel();
    this.timer = null;
    const speed = this.sim?.speed ?? 1;
    return Math.max(0, timer.dueAt - this.scheduler.now()) * speed;
  }

  /** Something changed: refresh the status and save. */
  private changed() {
    const sim = this.sim;
    this.status = sim
      ? {
          joinCode: sim.round.joinCode,
          seed: sim.seed,
          ballCount: sim.ballCount,
          speed: sim.speed,
          playing: sim.playing,
          stepsDone: sim.stepsDone,
          stepsTotal: sim.script.length,
          eventCount: sim.events.length,
          finished: this.isFinished(sim),
          endedBy: sim.endedBy,
          stealArmed: this.stealArmed,
          coupon: this.couponOf(sim),
        }
      : null;
    for (const listener of [...this.statusListeners]) listener();
    this.save(sim);
  }

  private save(sim: Simulation | null) {
    const storage = this.storage;
    if (!storage) return;
    const saved: SavedSimulation | null = sim && {
      version: 1,
      seed: sim.seed,
      ballCount: sim.ballCount,
      events: sim.events,
      stepsDone: sim.stepsDone,
      claims: [...sim.claims],
      speed: sim.speed,
      playing: sim.playing,
      endedBy: sim.endedBy,
    };
    const json = saved && JSON.stringify(saved);
    this.saving = this.saving
      .then(() => (json ? storage.setItem(STORAGE_KEY, json) : storage.removeItem(STORAGE_KEY)))
      .catch(() => undefined);
  }

  private async restore() {
    if (!this.storage) return;
    let saved: SavedSimulation | null = null;
    try {
      const json = await this.storage.getItem(STORAGE_KEY);
      saved = json ? (JSON.parse(json) as SavedSimulation) : null;
    } catch {
      saved = null;
    }
    if (!saved || saved.version !== 1 || this.touched) return;
    const sim = this.build(saved.seed, saved.ballCount);
    sim.events = saved.events;
    sim.stepsDone = Math.min(saved.stepsDone, sim.script.length);
    sim.claims = new Map(saved.claims);
    sim.speed = saved.speed;
    sim.playing = saved.playing;
    sim.endedBy = saved.endedBy;
    this.sim = sim;
    this.changed();
    this.scheduleNext();
  }
}

/**
 * The game would ignore this sensor event: its ball is done with that hole (holed, capped, or
 * moved on past it), or the round is over.
 */
function alreadyPlayed(game: GameState, event: SensorEvent): boolean {
  if (game.status === 'ended') return true;
  const hole = game.scores
    .find((s) => s.ball === event.ball)
    ?.holes.find((h) => h.hole === event.hole);
  return hole !== undefined && hole.finish !== null;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
