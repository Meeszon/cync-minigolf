import type { FakeNetwork } from '@/backend/fake-network';
import type { BallId, CouponId, Course, ScoreField } from '@/domain';

import { RECONNECT, backoffDelay } from '../backoff';
import type {
  JoinResult,
  PhoneId,
  RoundListener,
  RoundService,
  RoundSession,
  SendResult,
} from '../round-service';
import { systemScheduler, type Scheduler } from '../scheduler';
import type { Simulation, Simulator } from './simulator';
import { simulatedField } from './score-field';

export interface SimulatedLink {
  network?: FakeNetwork;
  scheduler?: Scheduler;
  random?: () => number;
  field?: (course: Course, seed: number) => ScoreField;
}

export class SimulatorRoundService implements RoundService {
  constructor(
    private readonly simulator: Simulator,
    private readonly link: SimulatedLink = {},
  ) {}

  private get online(): boolean {
    return this.link.network?.getState().online ?? true;
  }

  get ready(): Promise<void> {
    return this.simulator.ready;
  }

  async join(code: string, phone: PhoneId): Promise<JoinResult> {
    await this.simulator.ready;
    if (!this.online) return { ok: false, reason: 'unreachable' };
    const typed = code.trim();
    this.simulator.openDeskRound(typed);
    const sim = this.simulator.sim;
    if (!sim || typed !== sim.round.joinCode) return { ok: false, reason: 'wrongCode' };
    return this.joined(sim, phone);
  }

  async redeemCoupon(coupons: readonly CouponId[]): Promise<SendResult> {
    await this.simulator.ready;
    if (!this.online) return { ok: false, reason: 'unreachable' };
    return this.simulator.redeemCoupons(coupons);
  }

  flush(): Promise<void> {
    return this.simulator.flush();
  }

  private joined(sim: Simulation, phone: PhoneId) {
    const claimed = [...sim.claims].find(([, by]) => by === phone);
    return {
      ok: true,
      session: this.session(sim, phone),
      claimedBall: claimed?.[0] ?? null,
    } as const;
  }

  private session(sim: Simulation, phone: PhoneId): RoundSession {
    const simulator = this.simulator;
    const { network, scheduler = systemScheduler, random, field = simulatedField } = this.link;
    const mine = new Map<RoundListener, RoundListener>();
    let up = true;
    let tries = 0;
    let retry: (() => void) | null = null;

    const reach = (status: 'connected' | 'reconnecting') => {
      for (const listener of mine.keys()) {
        if (status === 'connected') listener.onEvents([...sim.events]);
        listener.onConnection?.(status);
      }
    };
    const tryAgain = (ms: number) => {
      retry?.();
      retry = scheduler.schedule(() => {
        retry = null;
        if (this.online) {
          up = true;
          tries = 0;
          // What was missed comes first, so the app catches up before it calls itself connected.
          reach('connected');
        } else {
          tryAgain(backoffDelay(++tries, random));
        }
      }, ms);
    };
    const stopFollowing = network?.subscribe(({ online }, was) => {
      if (online === was.online) return;
      if (!online && up) {
        up = false;
        reach('reconnecting');
        tryAgain(backoffDelay(++tries, random));
      } else if (online && !up) {
        tryAgain(RECONNECT.online);
      }
    });

    const send = (apply: () => SendResult): Promise<SendResult> =>
      Promise.resolve(simulator.sim === sim && up ? apply() : { ok: false, reason: 'unreachable' });
    const hasBall = (ball: BallId) => sim.round.balls.some((b) => b.id === ball);

    return {
      round: sim.round,
      subscribe: (listener) => {
        const relay: RoundListener = {
          onEvents: (events) => {
            if (up) listener.onEvents(events);
          },
        };
        mine.set(listener, relay);
        sim.listeners.add(relay);
        listener.onConnection?.(up ? 'connected' : 'reconnecting');
        if (up && sim.events.length > 0) listener.onEvents([...sim.events]);
        return () => {
          mine.delete(listener);
          sim.listeners.delete(relay);
        };
      },
      claimBall: (ball) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by === phone) return { ok: true };
          if (by !== undefined) return { ok: false, reason: 'ballTaken' };
          if ([...sim.claims.values()].includes(phone)) {
            return { ok: false, reason: 'alreadyClaimed' };
          }
          if (simulator.stealArmed) {
            simulator.stealArmed = false;
            simulator.simulatePhoneJoin(undefined, ball);
            return { ok: false, reason: 'ballTaken' };
          }
          sim.claims.set(ball, phone);
          simulator.emit(sim, { type: 'playerJoined', ball });
          simulator.phoneClaimed(sim);
          return { ok: true };
        }),
      releaseBall: (ball) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by === undefined) return { ok: true };
          if (by !== phone) return { ok: false, reason: 'notYourBall' };
          sim.claims.delete(ball);
          simulator.emit(sim, { type: 'playerReleased', ball });
          return { ok: true };
        }),
      nameBall: (ball, name) =>
        send(() => {
          if (!hasBall(ball)) return { ok: false, reason: 'invalid' };
          const by = sim.claims.get(ball);
          if (by !== undefined && by !== phone) return { ok: false, reason: 'notYourBall' };
          simulator.emit(sim, { type: 'playerNamed', ball, name: name.trim() });
          return { ok: true };
        }),
      fixScore: (hole, ball, strokes) =>
        send(() => {
          const holeExists = simulator.courseOf(sim).holes.some((h) => h.number === hole);
          if (!hasBall(ball) || !holeExists || !Number.isInteger(strokes) || strokes < 0) {
            return { ok: false, reason: 'invalid' };
          }
          simulator.emit(sim, { type: 'scoreFixed', hole, ball, strokes });
          return { ok: true };
        }),
      scoreField: (id) => {
        const course = sim.round.courses?.find((c) => c.id === id) ?? sim.round.course;
        return Promise.resolve(simulator.sim === sim && up ? field(course, sim.seed) : null);
      },
      nextRound: () => {
        if (!up) return Promise.resolve({ ok: false, reason: 'unreachable' });
        const next = simulator.nextRound(sim);
        return Promise.resolve(next ? this.joined(next, phone) : { ok: false, reason: 'invalid' });
      },
      close: () => {
        for (const relay of mine.values()) sim.listeners.delete(relay);
        mine.clear();
        stopFollowing?.();
        retry?.();
        retry = null;
      },
    };
  }
}
