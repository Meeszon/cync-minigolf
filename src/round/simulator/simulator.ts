import {
  courseInPlay,
  gameState,
  startingOn,
  type Ball,
  type BallId,
  type Course,
  type CouponId,
  type CourseId,
  type GameState,
  type Round,
  type RoundEvent,
} from '@/domain';
import type { VenueId } from '@/venue/types';

import type { PhoneId, RoundListener, SendResult } from '../round-service';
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
import { deskBalls, isDeskCode, venueOfCode } from './desk-code';
import { carriedSeats } from './next-round';
import { randomSeed } from './random';
import type { AutoplaySpeed, DeskRound } from './types';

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
  finished: boolean;
  endedBy: RoundEnding | null;
  stealArmed: boolean;
  coupons: { waiting: number; redeemed: number };
  dayPass: boolean;
}

export interface SimulatorOptions {
  scheduler?: Scheduler;
  storage?: KeyValueStorage;
  strokeCap?: number;
  deskRound?: DeskRound;
  courses?: (venue: VenueId) => readonly Course[];
  pickedCourse?: () => CourseId | null;
  demo?: boolean;
}

export interface Simulation {
  seed: number;
  ballCount: number;
  holes: HoleCount;
  round: Round;
  script: { course: Course; steps: AutoplayStep[] } | null;
  events: RoundEvent[];
  stepsDone: number;
  claims: Map<BallId, PhoneId>;
  seated: boolean;
  next: Simulation | null;
  speed: AutoplaySpeed;
  playing: boolean;
  endedBy: RoundEnding | null;
  listeners: Set<RoundListener>;
}

type UnsequencedEvent = DistributiveOmit<RoundEvent, 'seq'>;

interface SavedSimulation {
  version: 1;
  // Absent in rounds saved before every hole in one earned a coupon.
  roundId?: string;
  earlierCoupons?: [CouponId, boolean][];
  // Absent in rounds saved before desk rounds.
  joinCode?: string;
  // Absent in rounds saved before rounds named their venue.
  venue?: VenueId;
  seed: number;
  ballCount: number;
  // Absent in rounds saved before 9-hole rounds.
  holes?: HoleCount;
  // Absent in rounds saved before day passes.
  balls?: Ball[];
  seated?: boolean;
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
  readonly ready: Promise<void>;
  stealArmed = false;

  private readonly scheduler: Scheduler;
  private readonly storage: KeyValueStorage | null;
  private readonly strokeCap: number;
  private readonly deskRound: DeskRound | null;
  private readonly courses: (venue: VenueId) => readonly Course[];
  private readonly pickedCourse: () => CourseId | null;
  private readonly demo: boolean;
  private touched = false;
  private timer: { cancel: () => void; dueAt: number } | null = null;
  private pausedRemaining: number | null = null;
  private saving: Promise<void> = Promise.resolve();
  private status: SimulatorStatus | null = null;
  private readonly statusListeners = new Set<() => void>();
  private current: Simulation | null = null;
  private earlierCoupons = new Map<CouponId, boolean>();

  constructor(options: SimulatorOptions = {}) {
    this.scheduler = options.scheduler ?? systemScheduler;
    this.storage = options.storage ?? null;
    this.strokeCap = options.strokeCap ?? 15;
    this.deskRound = options.deskRound ?? null;
    this.courses = options.courses ?? (() => []);
    this.pickedCourse = options.pickedCourse ?? (() => null);
    this.demo = options.demo ?? false;
    this.ready = this.restore();
  }

  get sim(): Simulation | null {
    return this.current;
  }

  start(
    seed: number,
    ballCount: number,
    { holes = 18, ...named }: { joinCode?: string; venue?: VenueId; holes?: HoleCount } = {},
  ): Round {
    const sim = this.build(seed, ballCount, holes, named);
    this.open(sim);
    return sim.round;
  }

  nextRound(sim: Simulation): Simulation | null {
    if (sim.next) return sim.next;
    if (sim !== this.sim || !sim.round.dayPass || sim.endedBy) return null;
    const { joinCode, venue, balls } = sim.round;
    const next = this.build(randomSeed(), sim.ballCount, sim.holes, { joinCode, venue, balls });
    next.claims = new Map(sim.claims);
    next.seated = true;
    next.events = carriedSeats(this.game(sim).players, sim.claims);
    sim.next = next;
    this.emit(sim, { type: 'nextRoundStarted', round: next.round.id });
    this.open(next);
    if (!this.demo && this.deskRound) this.play(this.deskRound.speed);
    return next;
  }

  private open(sim: Simulation) {
    const earlier = this.sim;
    if (earlier) {
      for (const c of this.game(earlier).coupons) this.earlierCoupons.set(c.id, c.redeemed);
    }
    this.clear();
    this.current = sim;
    this.changed();
  }

  replaceRound(sim: Simulation, events: RoundEvent[]) {
    this.stopAutoplay();
    const held = new Set<BallId>();
    for (const e of events) {
      if (e.type === 'playerJoined') held.add(e.ball);
      else if (e.type === 'playerReleased') held.delete(e.ball);
    }
    const { joinCode, venue, id, balls } = sim.round;
    const next = this.build(sim.seed, sim.ballCount, sim.holes, {
      joinCode,
      venue,
      id,
      balls: [...balls],
    });
    next.events = events;
    next.seated = sim.seated;
    next.stepsDone = sim.stepsDone;
    next.claims = new Map([...sim.claims].filter(([ball]) => held.has(ball)));
    next.speed = sim.speed;
    sim.listeners.clear();
    this.current = next;
    this.touched = true;
    this.changed();
  }

  reset() {
    this.earlierCoupons.clear();
    this.clear();
    this.changed();
  }

  openDeskRound(code: string) {
    const desk = this.deskRound;
    const venue = venueOfCode(code);
    if (!desk || !venue || !isDeskCode(code, desk.joinCode)) return;
    const sim = this.sim;
    if (sim && sim.round.joinCode === code && !sim.endedBy) return;
    this.start(desk.seed ?? randomSeed(), deskBalls(code, desk), { joinCode: code, venue });
  }

  phoneClaimed(sim: Simulation) {
    const desk = this.deskRound;
    if (this.demo || !desk || sim !== this.sim || !isDeskCode(sim.round.joinCode, desk.joinCode))
      return;
    if (sim.playing || sim.stepsDone > 0 || sim.endedBy) return;
    this.play(desk.speed);
  }

  emit(sim: Simulation, event: UnsequencedEvent) {
    const sensed = 'hole' in event && event.type !== 'scoreFixed' && !event.course;
    const course = sensed ? this.courseOf(sim).id : undefined;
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

  played(sim: Simulation): Round {
    return startingOn(sim.round, this.pickedCourse());
  }

  courseOf(sim: Simulation): Course {
    return courseInPlay(this.played(sim), sim.events);
  }

  scriptOf(sim: Simulation): AutoplayStep[] {
    const course = this.teedOff(sim);
    if (sim.script?.course !== course) {
      const round = { ...sim.round, course };
      sim.script = {
        course,
        steps: autoplayScript({ seed: sim.seed, round, strokeCap: this.strokeCap }).steps,
      };
    }
    return sim.script.steps;
  }

  private teedOff(sim: Simulation): Course {
    const round = this.played(sim);
    for (const e of sim.events) {
      if (e.type === 'ballAtTee')
        return round.courses?.find((c) => c.id === e.course) ?? round.course;
    }
    return round.course;
  }

  couponsOf(sim: Simulation): SimulatorStatus['coupons'] {
    const coupons = this.game(sim).coupons;
    const redeemed = coupons.filter((c) => c.redeemed).length;
    return { waiting: coupons.length - redeemed, redeemed };
  }

  redeemCoupons(ids: readonly CouponId[]): SendResult {
    const sim = this.sim;
    const inRound = sim ? this.game(sim).coupons : [];
    const used = [...new Set(ids)].map((id) => ({
      id,
      here: inRound.some((c) => c.id === id),
      redeemed: inRound.find((c) => c.id === id)?.redeemed ?? this.earlierCoupons.get(id),
    }));
    if (used.length === 0 || used.some((c) => c.redeemed === undefined)) {
      return { ok: false, reason: 'noCoupon' };
    }
    if (used.some((c) => c.redeemed)) return { ok: false, reason: 'alreadyRedeemed' };
    for (const c of used) if (!c.here) this.earlierCoupons.set(c.id, true);
    const here = used.filter((c) => c.here).map((c) => c.id);
    if (sim && here.length > 0) this.emit(sim, { type: 'couponRedeemed', coupons: here });
    else this.changed();
    return { ok: true };
  }

  isFinished(sim: Simulation) {
    return sim.endedBy !== null || sim.stepsDone >= this.scriptOf(sim).length;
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
    const step = this.scriptOf(sim)[sim.stepsDone];
    sim.stepsDone += 1;
    if (step.kind === 'event') this.emit(sim, step.event);
    else if (step.kind === 'phoneJoins') this.simulatePhoneJoin(step.name);
    else this.endRound('ballsReturned');
    if (this.isFinished(sim)) sim.playing = false;
    this.changed();
  }

  skipPlayed(sim: Simulation) {
    let game: GameState | null = null;
    const script = this.scriptOf(sim);
    while (sim.stepsDone < script.length) {
      const step = script[sim.stepsDone];
      if (step.kind === 'ballsReturned') return;
      if (step.kind === 'phoneJoins' && !this.demo && !sim.seated) return;
      if (step.kind === 'event' && !alreadyPlayed((game ??= this.game(sim)), step.event)) return;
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
    const base = this.pausedRemaining ?? this.scriptOf(sim)[sim.stepsDone].delay;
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

  private stopTimer(): number | null {
    const timer = this.timer;
    if (!timer) return null;
    timer.cancel();
    this.timer = null;
    const speed = this.sim?.speed ?? 1;
    return Math.max(0, timer.dueAt - this.scheduler.now()) * speed;
  }

  // useSyncExternalStore: the same object until something changes.
  getStatus = (): SimulatorStatus | null => this.status;

  subscribeStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  };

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
          stepsTotal: this.scriptOf(sim).length,
          eventCount: sim.events.length,
          finished: this.isFinished(sim),
          endedBy: sim.endedBy,
          stealArmed: this.stealArmed,
          coupons: this.couponsOf(sim),
          dayPass: sim.round.dayPass,
        }
      : null;
    for (const listener of [...this.statusListeners]) listener();
    this.save(sim);
  }

  flush(): Promise<void> {
    return this.saving;
  }

  private build(
    seed: number,
    ballCount: number,
    holes: HoleCount,
    { joinCode, venue, balls, id = `round-${randomSeed().toString(36)}` }: Partial<Round> = {},
  ): Simulation {
    const seeded = simulatedRound(seed, ballCount, holes, venue);
    const courses = this.courses(seeded.venue).map((c) => ({
      ...c,
      holes: c.holes.slice(0, holes),
    }));
    const round: Round = {
      ...seeded,
      id,
      ...(joinCode && { joinCode }),
      ...(balls && { balls }),
      ...(courses.length > 1 && { course: courses[0], courses }),
    };
    return {
      seed,
      ballCount: round.balls.length,
      holes,
      round,
      script: null,
      events: [],
      stepsDone: 0,
      claims: new Map(),
      seated: false,
      next: null,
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
      roundId: sim.round.id,
      earlierCoupons: [...this.earlierCoupons],
      joinCode: sim.round.joinCode,
      venue: sim.round.venue,
      seed: sim.seed,
      ballCount: sim.ballCount,
      holes: sim.holes,
      balls: [...sim.round.balls],
      seated: sim.seated,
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
    const holes = saved.holes === 9 ? 9 : 18;
    const sim = this.build(saved.seed, saved.ballCount, holes, {
      joinCode: saved.joinCode,
      venue: saved.venue,
      id: saved.roundId,
      balls: saved.balls,
    });
    sim.seated = saved.seated ?? false;
    this.earlierCoupons = new Map(saved.earlierCoupons);
    sim.events = saved.events;
    sim.stepsDone = Math.min(saved.stepsDone, this.scriptOf(sim).length);
    sim.claims = new Map(saved.claims);
    sim.speed = saved.speed;
    sim.playing = saved.playing;
    sim.endedBy = saved.endedBy;
    this.current = sim;
    this.changed();
    this.scheduleNext();
  }
}

function alreadyPlayed(game: GameState, event: SensorEvent): boolean {
  if (game.status === 'ended') return true;
  const hole = game.scores
    .find((s) => s.ball === event.ball)
    ?.holes.find((h) => h.hole === event.hole);
  return hole !== undefined && hole.finish !== null;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
