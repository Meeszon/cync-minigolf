import type { BallId, GameState, Round, RoundEvent } from '@/domain';

import type { SensorEvent } from './autoplay';
import type { HoleCount } from './course';
import { randomSeed } from './random';
import type { RoundEnding, Simulator, SimulatorStatus, UnsequencedEvent } from './simulator';
import type { AutoplaySpeed } from './types';

export class SimulatorControls {
  constructor(private readonly simulator: Simulator) {}

  /** Replaces any other simulated round. Autoplay waits, paused. */
  startRound(options: { seed?: number; ballCount?: number; holes?: HoleCount } = {}): Round {
    const seed = options.seed ?? randomSeed();
    return this.simulator.start(seed, options.ballCount ?? 4, { holes: options.holes });
  }

  play(speed: AutoplaySpeed) {
    this.simulator.play(speed);
  }

  pause() {
    this.simulator.pause();
  }

  /** Returns false when there is no next step. */
  step(): boolean {
    return this.simulator.step();
  }

  /** `ball` if open, else the first unnamed open seat, else any; null if none. */
  simulatePhoneJoin(name?: string, ball?: BallId): BallId | null {
    return this.simulator.simulatePhoneJoin(name, ball);
  }

  /** The next claim of an open ball is turned down (`ballTaken`), as when two phones race. */
  stealNextClaim(armed = true) {
    this.simulator.stealArmed = armed;
    this.simulator.changed();
  }

  /** Autoplay carries on with its own script; pause it first to play by hand. */
  sense(event: SensorEvent) {
    const sim = this.simulator.sim;
    if (!sim || sim.endedBy) return;
    this.simulator.emit(sim, event);
  }

  /** Another phone redeems (its Order checkout, M2). False when there is no coupon to use. */
  redeemCouponElsewhere(): boolean {
    const sim = this.simulator.sim;
    if (!sim || this.simulator.couponOf(sim) !== 'waiting') return false;
    this.simulator.emit(sim, { type: 'couponRedeemed' });
    return true;
  }

  /** Turns play by hand (two strokes each), to set up a hole in one that ends the round. */
  playToLastTurn(): boolean {
    return this.playTurnsWhile(
      (game, last) => !(game.currentHole === last && game.upNext.length === 0),
    );
  }

  /** Plays out the current hole by hand; on the last hole it stops before the round's last turn. */
  playToNextHole(): boolean {
    let hole: number | null = null;
    return this.playTurnsWhile((game, last) => {
      hole ??= game.currentHole;
      if (game.currentHole === last && game.upNext.length === 0) return false;
      return game.currentHole === hole;
    });
  }

  /** The balls are not returned. */
  playToEnd(): boolean {
    const simulator = this.simulator;
    const sim = simulator.sim;
    if (!sim || sim.endedBy || simulator.game(sim).status === 'ended') return false;
    simulator.stopAutoplay();
    sim.playing = false;
    for (;;) {
      simulator.skipPlayed(sim);
      if (simulator.isFinished(sim) || simulator.game(sim).status === 'ended') break;
      if (sim.script[sim.stepsDone].kind === 'ballsReturned') break;
      simulator.runStep(sim);
    }
    // The script ran out first (turns played by hand left it behind): finish by hand.
    if (simulator.game(sim).status !== 'ended') this.playTurnsWhile(() => true);
    simulator.changed();
    return true;
  }

  /** Drops everything from the last hole in one on; returns that holing, to send with `sense`. */
  rewindLastHoleInOne(): SensorEvent | null {
    const sim = this.simulator.sim;
    if (!sim) return null;
    const last = this.simulator.game(sim).holesInOne.at(-1);
    if (!last) return null;
    const at = sim.events.findLastIndex(
      (e) => e.type === 'ballHoled' && e.ball === last.ball && e.hole === last.hole,
    );
    if (at < 0) return null;
    this.simulator.replaceRound(sim, sim.events.slice(0, at));
    return { type: 'ballHoled', hole: last.hole, ball: last.ball };
  }

  /** Every hole in one so far becomes a two and a used coupon is forgotten. */
  takeBackCoupon(): boolean {
    const sim = this.simulator.sim;
    if (!sim || this.simulator.couponOf(sim) === 'none') return false;
    const aces = new Set(this.simulator.game(sim).holesInOne.map((h) => `${h.ball}:${h.hole}`));
    const events: UnsequencedEvent[] = [];
    for (const event of sim.events) {
      if (event.type === 'couponRedeemed') continue;
      if (event.type === 'ballHoled' && aces.delete(`${event.ball}:${event.hole}`)) {
        // A one-stroke holing is that stroke going in: add two strokes to make it a two.
        events.push({ type: 'stroke', hole: event.hole, ball: event.ball });
        events.push({ type: 'stroke', hole: event.hole, ball: event.ball });
      }
      events.push(event);
    }
    this.simulator.replaceRound(
      sim,
      events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
    );
    return true;
  }

  endRound(how: RoundEnding) {
    this.simulator.endRound(how);
  }

  /** Its join code no longer joins. */
  reset() {
    this.simulator.reset();
  }

  /** For useSyncExternalStore: the same object until something changes. */
  getStatus = (): SimulatorStatus | null => this.simulator.getStatus();

  subscribeStatus = (listener: () => void): (() => void) =>
    this.simulator.subscribeStatus(listener);

  /** Tee (unless on it), stroke, stroke, holed per turn while `more` holds. */
  private playTurnsWhile(more: (game: GameState, last: number | undefined) => boolean): boolean {
    const simulator = this.simulator;
    const sim = simulator.sim;
    if (!sim || sim.endedBy) return false;
    const holes = sim.round.course.holes;
    const last = holes[holes.length - 1]?.number;
    let played = false;
    let game = simulator.game(sim);
    if (game.status === 'notStarted' && holes[0]) {
      simulator.emit(sim, {
        type: 'ballAtTee',
        hole: holes[0].number,
        ball: sim.round.balls[0].id,
      });
      played = true;
      game = simulator.game(sim);
    }
    while (game.status === 'playing' && game.activeBall && game.currentHole !== null) {
      if (!more(game, last)) break;
      const turn = { hole: game.currentHole, ball: game.activeBall };
      if (!game.activeOnTee) simulator.emit(sim, { type: 'ballAtTee', ...turn });
      simulator.emit(sim, { type: 'stroke', ...turn });
      simulator.emit(sim, { type: 'stroke', ...turn });
      simulator.emit(sim, { type: 'ballHoled', ...turn });
      played = true;
      game = simulator.game(sim);
    }
    return played;
  }
}
