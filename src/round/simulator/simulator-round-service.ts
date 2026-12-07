// The simulator as the app's round service: a round that lives on the device, reached through the
// same RoundService interface the real backend will implement. What phones send lands on the
// simulated round (simulator.ts); the dev panel drives that round through SimulatorControls.

import type { BallId } from '@/domain';

import type {
  JoinResult,
  PhoneId,
  RoundListener,
  RoundService,
  RoundSession,
  SendResult,
} from '../round-service';
import type { Simulation, Simulator } from './simulator';
import { simulatedField } from './score-field';

export class SimulatorRoundService implements RoundService {
  constructor(private readonly simulator: Simulator) {}

  /** Resolves once a round saved before a relaunch is back. */
  get ready(): Promise<void> {
    return this.simulator.ready;
  }

  async join(code: string, phone: PhoneId): Promise<JoinResult> {
    await this.simulator.ready;
    const sim = this.simulator.sim;
    if (!sim || code.trim() !== sim.round.joinCode) return { ok: false, reason: 'wrongCode' };
    const claimed = [...sim.claims].find(([, by]) => by === phone);
    return { ok: true, session: this.session(sim, phone), claimedBall: claimed?.[0] ?? null };
  }

  /** Resolves once everything is saved. */
  flush(): Promise<void> {
    return this.simulator.flush();
  }

  private session(sim: Simulation, phone: PhoneId): RoundSession {
    const simulator = this.simulator;
    const mine = new Set<RoundListener>();
    /** Sends go to this round only while it is the simulator's round. */
    const send = (apply: () => SendResult): Promise<SendResult> =>
      Promise.resolve(simulator.sim === sim ? apply() : { ok: false, reason: 'unreachable' });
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
          if (simulator.stealArmed) {
            simulator.stealArmed = false;
            simulator.simulatePhoneJoin(undefined, ball);
            return { ok: false, reason: 'ballTaken' };
          }
          sim.claims.set(ball, phone);
          simulator.emit(sim, { type: 'playerJoined', ball });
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
          const holeExists = sim.round.course.holes.some((h) => h.number === hole);
          if (!hasBall(ball) || !holeExists || !Number.isInteger(strokes) || strokes < 0) {
            return { ok: false, reason: 'invalid' };
          }
          simulator.emit(sim, { type: 'scoreFixed', hole, ball, strokes });
          return { ok: true };
        }),
      redeemCoupon: () =>
        send(() => {
          // Once per round, whichever phone asks first (the real backend checks the same).
          const coupon = simulator.couponOf(sim);
          if (coupon === 'none') return { ok: false, reason: 'noCoupon' };
          if (coupon === 'redeemed') return { ok: false, reason: 'alreadyRedeemed' };
          simulator.emit(sim, { type: 'couponRedeemed' });
          return { ok: true };
        }),
      scoreField: () =>
        Promise.resolve(simulator.sim === sim ? simulatedField(sim.round.course, sim.seed) : null),
      close: () => {
        for (const listener of mine) sim.listeners.delete(listener);
        mine.clear();
      },
    };
  }
}
