// DEV TOOL: the dev panel's and dev strip's hold on the simulated round: start it, run or step
// autoplay, play sensor events by hand, jump ahead, replay a hole in one, end or reset it. The app
// itself only reaches the round through SimulatorRoundService.

import type { BallId, GameState, Round, RoundEvent } from '@/domain';

import type { SensorEvent } from './autoplay';
import type {
  AutoplaySpeed,
  RoundEnding,
  Simulator,
  SimulatorStatus,
  UnsequencedEvent,
} from './simulator';

export class SimulatorControls {
  constructor(private readonly simulator: Simulator) {}

  /** Starts a new simulated round in place of any other. Autoplay waits, paused. */
  startRound(options: { seed?: number; ballCount?: number } = {}): Round {
    const seed = options.seed ?? Math.floor(Math.random() * 2 ** 31);
    return this.simulator.start(seed, options.ballCount ?? 4);
  }

  /** Runs autoplay at this speed. */
  play(speed: AutoplaySpeed) {
    this.simulator.play(speed);
  }

  pause() {
    this.simulator.pause();
  }

  /** Runs the next autoplay step now. Returns false when there is none. */
  step(): boolean {
    return this.simulator.step();
  }

  /**
   * Another phone joins: it claims the first open seat nobody has typed a name for (else the
   * first open seat; or `ball`, if that one is open) and names its player. Returns the ball, or
   * null when there is no open seat for it.
   */
  simulatePhoneJoin(name?: string, ball?: BallId): BallId | null {
    return this.simulator.simulatePhoneJoin(name, ball);
  }

  /**
   * Arms a race: the next time a phone claims an open ball, a simulated phone gets it first and
   * the claim is turned down (`ballTaken`), as when two phones pick the same ball at once.
   */
  stealNextClaim(armed = true) {
    this.simulator.stealArmed = armed;
    this.simulator.changed();
  }

  /**
   * A sensor event now, outside autoplay: stroke or hole a ball, put a ball on a tee. Autoplay
   * carries on with its own script; pause it first to play by hand.
   */
  sense(event: SensorEvent) {
    const sim = this.simulator.sim;
    if (!sim || sim.endedBy) return;
    this.simulator.emit(sim, event);
  }

  /**
   * Another phone uses the round's coupon (its Order checkout, M2). Returns false when there is
   * no coupon to use (none earned, or used already).
   */
  redeemCouponElsewhere(): boolean {
    const sim = this.simulator.sim;
    if (!sim || this.simulator.couponOf(sim) !== 'waiting') return false;
    this.simulator.emit(sim, { type: 'couponRedeemed' });
    return true;
  }

  /**
   * Plays every turn but the round's last by hand (two strokes each), starting the round if it has
   * not started: the way to a hole in one that ends the round. Returns false when the round is
   * over or already on its last turn.
   */
  playToLastTurn(): boolean {
    return this.playTurnsWhile(
      (game, last) => !(game.currentHole === last && game.upNext.length === 0),
    );
  }

  /**
   * The dev strip's Next hole: plays every turn left on the hole being played by hand (two strokes
   * each), starting the round if it has not started, so the next hole is up. On the last hole it
   * stops before the round's last turn, as playToLastTurn does. Returns false when there was
   * nothing to play.
   */
  playToNextHole(): boolean {
    let hole: number | null = null;
    return this.playTurnsWhile((game, last) => {
      hole ??= game.currentHole;
      if (game.currentHole === last && game.upNext.length === 0) return false;
      return game.currentHole === hole;
    });
  }

  /** Plays the rest of the round at once; the balls are not returned. */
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

  /**
   * The dev strip's Replay: takes the round back to just before its last hole in one, so it can
   * be played again. Everything from that holing on is dropped (later strokes, a coupon used, the
   * round's end) and autoplay pauses. The round comes back as a new round object with the same
   * code and seed: phones must join again (their sessions go quiet), and the screen they show it
   * on starts fresh. Returns the holing to send again with `sense`, or null when the round has no
   * hole in one.
   */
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

  /**
   * The dev strip's Coupon hole in one: takes the round's coupon back, so the next hole in one
   * earns it again and plays the coupon moment. Every hole in one so far becomes a hole in two
   * (two strokes before its holing), and a coupon used is forgotten. Like Replay, the round comes
   * back as a new round object: phones must join again. Returns false when no coupon was given.
   */
  takeBackCoupon(): boolean {
    const sim = this.simulator.sim;
    if (!sim || this.simulator.couponOf(sim) === 'none') return false;
    const aces = new Set(this.simulator.game(sim).holesInOne.map((h) => `${h.ball}:${h.hole}`));
    const events: UnsequencedEvent[] = [];
    for (const event of sim.events) {
      if (event.type === 'couponRedeemed') continue;
      if (event.type === 'ballHoled' && aces.delete(`${event.ball}:${event.hole}`)) {
        // A holing after one stroke is that stroke going in (still a hole in one): two strokes.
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

  /** The balls are returned, or the desk ends the round by hand. */
  endRound(how: RoundEnding) {
    this.simulator.endRound(how);
  }

  /** Forgets the simulated round. Its join code no longer joins. */
  reset() {
    this.simulator.reset();
  }

  /** For the dev panel (useSyncExternalStore): the same object until something changes. */
  getStatus = (): SimulatorStatus | null => this.simulator.getStatus();

  subscribeStatus = (listener: () => void): (() => void) =>
    this.simulator.subscribeStatus(listener);

  /**
   * Plays turns by hand (stroke, stroke, holed) while `more` says so, after putting the first ball
   * on the first tee if the round has not started. `last` is the course's last hole.
   */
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
      simulator.emit(sim, { type: 'stroke', ...turn });
      simulator.emit(sim, { type: 'stroke', ...turn });
      simulator.emit(sim, { type: 'ballHoled', ...turn });
      played = true;
      game = simulator.game(sim);
    }
    return played;
  }
}
