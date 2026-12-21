import type { BallId, GameState, Round, RoundEvent } from '@/domain';
import type { VenueId } from '@/venue/types';

import type { SensorEvent } from './autoplay';
import type { HoleCount } from './course';
import { randomSeed } from './random';
import type { RoundEnding, Simulator, SimulatorStatus } from './simulator';
import type { AutoplaySpeed } from './types';

const SENSED = new Set<RoundEvent['type']>(['ballAtTee', 'stroke', 'ballHoled']);

export class SimulatorControls {
  constructor(private readonly simulator: Simulator) {}

  startRound(
    options: { seed?: number; ballCount?: number; holes?: HoleCount; venue?: VenueId } = {},
  ): Round {
    const { seed = randomSeed(), ballCount = 4, holes, venue } = options;
    return this.simulator.start(seed, ballCount, { holes, venue });
  }

  play(speed: AutoplaySpeed) {
    this.simulator.play(speed);
  }

  pause() {
    this.simulator.pause();
  }

  step(): boolean {
    return this.simulator.step();
  }

  simulatePhoneJoin(name?: string, ball?: BallId): BallId | null {
    return this.simulator.simulatePhoneJoin(name, ball);
  }

  stealNextClaim(armed = true) {
    this.simulator.stealArmed = armed;
    this.simulator.changed();
  }

  sense(event: SensorEvent) {
    const sim = this.simulator.sim;
    if (!sim || sim.endedBy) return;
    this.simulator.emit(sim, event);
  }

  redeemCouponElsewhere(): boolean {
    const sim = this.simulator.sim;
    const waiting = sim && this.simulator.game(sim).coupons.find((c) => !c.redeemed);
    if (!waiting) return false;
    return this.simulator.redeemCoupons([waiting.id]).ok;
  }

  playToLastTurn(): boolean {
    return this.playTurnsWhile(
      (game, last) => !(game.currentHole === last && game.upNext.length === 0),
    );
  }

  playToNextHole(): boolean {
    let hole: number | null = null;
    return this.playTurnsWhile((game, last) => {
      hole ??= game.currentHole;
      if (game.currentHole === last && game.upNext.length === 0) return false;
      return game.currentHole === hole;
    });
  }

  playToEnd(): boolean {
    const simulator = this.simulator;
    const sim = simulator.sim;
    if (!sim || sim.endedBy || simulator.game(sim).status === 'ended') return false;
    simulator.stopAutoplay();
    sim.playing = false;
    for (;;) {
      simulator.skipPlayed(sim);
      if (simulator.isFinished(sim) || simulator.game(sim).status === 'ended') break;
      if (simulator.scriptOf(sim)[sim.stepsDone].kind === 'ballsReturned') break;
      simulator.runStep(sim);
    }
    if (simulator.game(sim).status !== 'ended') this.playTurnsWhile(() => true);
    simulator.changed();
    return true;
  }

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

  undoLastSensed(): boolean {
    const sim = this.simulator.sim;
    if (!sim || sim.endedBy) return false;
    const at = sim.events.findLastIndex((e) => SENSED.has(e.type));
    if (at < 0) return false;
    const kept = sim.events.filter((_, i) => i !== at).map((e, i) => ({ ...e, seq: i + 1 }));
    this.simulator.replaceRound(sim, kept);
    return true;
  }

  startNextRoundElsewhere(): boolean {
    const sim = this.simulator.sim;
    return sim !== null && this.simulator.nextRound(sim) !== null;
  }

  endRound(how: RoundEnding) {
    this.simulator.endRound(how);
  }

  reset() {
    this.simulator.reset();
  }

  // useSyncExternalStore: the same object until something changes.
  getStatus = (): SimulatorStatus | null => this.simulator.getStatus();

  subscribeStatus = (listener: () => void): (() => void) =>
    this.simulator.subscribeStatus(listener);

  private playTurnsWhile(more: (game: GameState, last: number | undefined) => boolean): boolean {
    const simulator = this.simulator;
    const sim = simulator.sim;
    if (!sim || sim.endedBy) return false;
    const holes = simulator.courseOf(sim).holes;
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
