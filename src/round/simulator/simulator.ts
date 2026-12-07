// The simulator's shared core: the simulated round, its autoplay, its status and its saving. Two
// faces sit on it: the round service the app joins (simulator-round-service.ts) and the dev
// panel's controls (simulator-controls.ts). Only those two use it.

import { gameState, type BallId, type GameState, type Round, type RoundEvent } from '@/domain';

import type { PhoneId, RoundListener } from '../round-service';
import { systemScheduler, type Scheduler } from '../scheduler';
import type { KeyValueStorage } from '../storage';
import {
  PLAYER_NAMES,
  autoplayScript,
  simulatedRound,
  type AutoplayStep,
  type SensorEvent,
} from './autoplay';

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

/** The simulated round and everything autoplay needs to carry on with it. */
export interface Simulation {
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

/** A round event before it is given its `seq`. */
export type UnsequencedEvent = DistributiveOmit<RoundEvent, 'seq'>;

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

export class Simulator {
  /** Resolves once a round saved before a relaunch is back. */
  readonly ready: Promise<void>;
  /** See SimulatorControls.stealNextClaim. */
  stealArmed = false;

  private readonly scheduler: Scheduler;
  private readonly storage: KeyValueStorage | null;
  private readonly strokeCap: number;
  /** A round was started or reset before the saved one came back: the saved one is stale. */
  private touched = false;
  private timer: { cancel: () => void; dueAt: number } | null = null;
  /** Time left (at 1×) of the step that was waiting when autoplay paused. */
  private pausedRemaining: number | null = null;
  private saving: Promise<void> = Promise.resolve();
  private status: SimulatorStatus | null = null;
  private readonly statusListeners = new Set<() => void>();
  private current: Simulation | null = null;

  constructor(options: SimulatorOptions = {}) {
    this.scheduler = options.scheduler ?? systemScheduler;
    this.storage = options.storage ?? null;
    this.strokeCap = options.strokeCap ?? 9;
    this.ready = this.restore();
  }

  // -------------------------------------------------------------------------------------------
  // The round

  /** The simulated round, or null when there is none. */
  get sim(): Simulation | null {
    return this.current;
  }

  /** Starts a new simulated round in place of any other. Autoplay waits, paused. */
  start(seed: number, ballCount: number): Round {
    this.clear();
    const sim = this.build(seed, ballCount);
    this.current = sim;
    this.changed();
    return sim.round;
  }

  /**
   * Puts a new round object with these events in the simulated round's place: the same seed and
   * code, autoplay where it was but paused, the claims those events still make. The old sessions
   * go quiet.
   */
  replaceRound(sim: Simulation, events: RoundEvent[]) {
    this.stopAutoplay();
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
    this.current = next;
    this.touched = true;
    this.changed();
  }

  /** Forgets the simulated round. Its join code no longer joins. */
  reset() {
    this.clear();
    this.changed();
  }

  /** Gives the event the next `seq`, logs it and hands it to every listener. */
  emit(sim: Simulation, event: UnsequencedEvent) {
    const sequenced = { ...event, seq: sim.events.length + 1 } as RoundEvent;
    sim.events.push(sequenced);
    for (const listener of [...sim.listeners]) listener.onEvents([sequenced]);
    this.changed();
  }

  /** Another phone joins (SimulatorControls.simulatePhoneJoin). */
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

  /** The balls are returned, or the desk ends the round by hand. */
  endRound(how: RoundEnding) {
    const sim = this.sim;
    if (!sim || sim.endedBy) return;
    this.stopAutoplay();
    sim.endedBy = how;
    sim.playing = false;
    this.emit(sim, { type: 'roundEnded' });
  }

  game(sim: Simulation): GameState {
    return gameState(sim.round, sim.events, { strokeCap: this.strokeCap });
  }

  /** The round's coupon, from its events (the game's own rule: the first hole in one earns it). */
  couponOf(sim: Simulation): SimulatorStatus['coupon'] {
    const coupon = this.game(sim).coupon;
    return coupon === null ? 'none' : coupon.redeemed ? 'redeemed' : 'waiting';
  }

  isFinished(sim: Simulation) {
    return sim.endedBy !== null || sim.stepsDone >= sim.script.length;
  }

  // -------------------------------------------------------------------------------------------
  // Autoplay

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
    this.stopAutoplay();
    this.runStep(sim);
    this.scheduleNext();
    return true;
  }

  /** Cancels the step autoplay is waiting for and forgets how long it had left. */
  stopAutoplay() {
    this.stopTimer();
    this.pausedRemaining = null;
  }

  runStep(sim: Simulation) {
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
  skipPlayed(sim: Simulation) {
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

  // -------------------------------------------------------------------------------------------
  // Status and saving

  /** For the dev panel (useSyncExternalStore): the same object until something changes. */
  getStatus = (): SimulatorStatus | null => this.status;

  subscribeStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  };

  /** Something changed: refresh the status and save. */
  changed() {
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

  /** Resolves once everything is saved. */
  flush(): Promise<void> {
    return this.saving;
  }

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
    this.stopAutoplay();
    this.sim?.listeners.clear();
    this.current = null;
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
    this.current = sim;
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
