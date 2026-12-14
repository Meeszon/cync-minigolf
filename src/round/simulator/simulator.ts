// Shared core behind SimulatorRoundService (what the app joins) and SimulatorControls (dev tools).

import {
  courseInPlay,
  gameState,
  startingOn,
  type BallId,
  type Course,
  type CourseId,
  type GameState,
  type Round,
  type RoundEvent,
} from '@/domain';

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
import type { HoleCount } from './course';
import type { DeskRound } from './desk-round';
import { randomSeed } from './random';

export type AutoplaySpeed = 1 | 5 | 20;
export const AUTOPLAY_SPEEDS: readonly AutoplaySpeed[] = [1, 5, 20];

/** Both reach the app as `roundEnded`. */
export type RoundEnding = 'ballsReturned' | 'desk';

export interface SimulatorStatus {
  joinCode: string;
  seed: number;
  ballCount: number;
  holes: HoleCount;
  speed: AutoplaySpeed;
  playing: boolean;
  stepsDone: number;
  stepsTotal: number;
  eventCount: number;
  /** The round ended or autoplay ran out of steps. */
  finished: boolean;
  endedBy: RoundEnding | null;
  stealArmed: boolean;
  coupon: 'none' | 'waiting' | 'redeemed';
}

export interface SimulatorOptions {
  scheduler?: Scheduler;
  /** Keeps the simulated round across relaunches, as the backend would. */
  storage?: KeyValueStorage;
  strokeCap?: number;
  /** Its code always joins a round, which plays itself once a phone claims a ball. */
  deskRound?: DeskRound;
  /** The venue's courses (PAR), read as a round is made. */
  courses?: () => readonly Course[];
  /** The phone's pick: the course the group plays until a ball is put on another's tee. */
  pickedCourse?: () => CourseId | null;
}

export interface Simulation {
  seed: number;
  ballCount: number;
  holes: HoleCount;
  round: Round;
  script: AutoplayStep[];
  events: RoundEvent[];
  stepsDone: number;
  claims: Map<BallId, PhoneId>;
  speed: AutoplaySpeed;
  playing: boolean;
  endedBy: RoundEnding | null;
  listeners: Set<RoundListener>;
}

export type UnsequencedEvent = DistributiveOmit<RoundEvent, 'seq'>;

interface SavedSimulation {
  version: 1;
  /** Missing in rounds saved before desk rounds: the seed's own code. */
  joinCode?: string;
  seed: number;
  ballCount: number;
  /** Missing in rounds saved before 9-hole rounds: 18. */
  holes?: HoleCount;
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
  stealArmed = false;

  private readonly scheduler: Scheduler;
  private readonly storage: KeyValueStorage | null;
  private readonly strokeCap: number;
  private readonly deskRound: DeskRound | null;
  private readonly courses: () => readonly Course[];
  private readonly pickedCourse: () => CourseId | null;
  /** A round was started or reset before the saved one came back: the saved one is stale. */
  private touched = false;
  private timer: { cancel: () => void; dueAt: number } | null = null;
  /** Time left at 1× of the step that was waiting when autoplay paused. */
  private pausedRemaining: number | null = null;
  private saving: Promise<void> = Promise.resolve();
  private status: SimulatorStatus | null = null;
  private readonly statusListeners = new Set<() => void>();
  private current: Simulation | null = null;

  constructor(options: SimulatorOptions = {}) {
    this.scheduler = options.scheduler ?? systemScheduler;
    this.storage = options.storage ?? null;
    this.strokeCap = options.strokeCap ?? 9;
    this.deskRound = options.deskRound ?? null;
    this.courses = options.courses ?? (() => []);
    this.pickedCourse = options.pickedCourse ?? (() => null);
    this.ready = this.restore();
  }

  get sim(): Simulation | null {
    return this.current;
  }

  /** Autoplay waits, paused. `joinCode` defaults to one made from the seed. */
  start(
    seed: number,
    ballCount: number,
    { joinCode, holes = 18 }: { joinCode?: string; holes?: HoleCount } = {},
  ): Round {
    this.clear();
    const sim = this.build(seed, ballCount, holes, joinCode);
    this.current = sim;
    this.changed();
    return sim.round;
  }

  /** Same seed and code, autoplay where it was but paused; the old sessions go quiet. */
  replaceRound(sim: Simulation, events: RoundEvent[]) {
    this.stopAutoplay();
    const held = new Set<BallId>();
    for (const e of events) {
      if (e.type === 'playerJoined') held.add(e.ball);
      else if (e.type === 'playerReleased') held.delete(e.ball);
    }
    const next = this.build(sim.seed, sim.ballCount, sim.holes, sim.round.joinCode);
    next.events = events;
    next.stepsDone = sim.stepsDone;
    next.claims = new Map([...sim.claims].filter(([ball]) => held.has(ball)));
    next.speed = sim.speed;
    sim.listeners.clear();
    this.current = next;
    this.touched = true;
    this.changed();
  }

  /** Its join code no longer joins. */
  reset() {
    this.clear();
    this.changed();
  }

  /** The desk code joins its open round, or a fresh one when there is none or it has ended. */
  openDeskRound(code: string) {
    const desk = this.deskRound;
    if (!desk || code !== desk.joinCode) return;
    const sim = this.sim;
    if (sim && sim.round.joinCode === code && !sim.endedBy) return;
    this.start(desk.seed ?? randomSeed(), desk.ballCount, { joinCode: desk.joinCode });
  }

  /** The group starts playing once a phone has its ball, so nobody has to press play. */
  phoneClaimed(sim: Simulation) {
    const desk = this.deskRound;
    if (!desk || sim !== this.sim || sim.round.joinCode !== desk.joinCode) return;
    if (sim.playing || sim.stepsDone > 0 || sim.endedBy) return;
    this.play(desk.speed);
  }

  emit(sim: Simulation, event: UnsequencedEvent) {
    const sensed = 'hole' in event && event.type !== 'scoreFixed' && !event.course;
    // Every sensor knows its course: one sent without plays the course the group is on.
    const course = sensed ? courseInPlay(this.played(sim), sim.events).id : undefined;
    const sequenced = {
      ...event,
      ...(course && { course }),
      seq: sim.events.length + 1,
    } as RoundEvent;
    sim.events.push(sequenced);
    for (const listener of [...sim.listeners]) listener.onEvents([sequenced]);
    this.changed();
  }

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

  endRound(how: RoundEnding) {
    const sim = this.sim;
    if (!sim || sim.endedBy) return;
    this.stopAutoplay();
    sim.endedBy = how;
    sim.playing = false;
    this.emit(sim, { type: 'roundEnded' });
  }

  game(sim: Simulation): GameState {
    return gameState(this.played(sim), sim.events, { strokeCap: this.strokeCap });
  }

  /** The round as the phone starts it: on its pick. */
  played(sim: Simulation): Round {
    return startingOn(sim.round, this.pickedCourse());
  }

  couponOf(sim: Simulation): SimulatorStatus['coupon'] {
    const coupon = this.game(sim).coupon;
    return coupon === null ? 'none' : coupon.redeemed ? 'redeemed' : 'waiting';
  }

  isFinished(sim: Simulation) {
    return sim.endedBy !== null || sim.stepsDone >= sim.script.length;
  }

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

  /** Returns false when there is no next step. */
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

  /** Played by hand, the round gets ahead of the script: skip to the first step that counts. */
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

  /** Returns the time left at 1×, or null if none was running. */
  private stopTimer(): number | null {
    const timer = this.timer;
    if (!timer) return null;
    timer.cancel();
    this.timer = null;
    const speed = this.sim?.speed ?? 1;
    return Math.max(0, timer.dueAt - this.scheduler.now()) * speed;
  }

  /** For useSyncExternalStore: the same object until something changes. */
  getStatus = (): SimulatorStatus | null => this.status;

  subscribeStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  };

  /** Refreshes the status and saves. */
  changed() {
    const sim = this.sim;
    this.status = sim
      ? {
          joinCode: sim.round.joinCode,
          seed: sim.seed,
          ballCount: sim.ballCount,
          holes: sim.holes,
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

  flush(): Promise<void> {
    return this.saving;
  }

  private build(seed: number, ballCount: number, holes: HoleCount, joinCode?: string): Simulation {
    const seeded = simulatedRound(seed, ballCount, holes);
    const courses = this.courses().map((c) => ({ ...c, holes: c.holes.slice(0, holes) }));
    const round: Round = {
      ...seeded,
      ...(joinCode && { joinCode }),
      ...(courses.length > 1 && { course: courses[0], courses }),
    };
    return {
      seed,
      ballCount: round.balls.length,
      holes,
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
      joinCode: sim.round.joinCode,
      seed: sim.seed,
      ballCount: sim.ballCount,
      holes: sim.holes,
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
    const sim = this.build(saved.seed, saved.ballCount, saved.holes === 9 ? 9 : 18, saved.joinCode);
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

/** The game would ignore it: the ball is done with that hole, or the round is over. */
function alreadyPlayed(game: GameState, event: SensorEvent): boolean {
  if (game.status === 'ended') return true;
  const hole = game.scores
    .find((s) => s.ball === event.ball)
    ?.holes.find((h) => h.hole === event.hole);
  return hole !== undefined && hole.finish !== null;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
