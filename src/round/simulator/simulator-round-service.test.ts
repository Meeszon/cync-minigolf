import { gameState, type RoundEvent } from '@/domain';

import type { RoundSession } from '../round-service';
import { memoryStorage } from '../storage';
import { createManualScheduler } from '../testing/manual-scheduler';
import { SimulatorRoundService } from './simulator-round-service';

const rules = { strokeCap: 9 };

function setup(options: { seed?: number; ballCount?: number } = {}) {
  const scheduler = createManualScheduler();
  const storage = memoryStorage();
  const simulator = new SimulatorRoundService({ scheduler, storage });
  const round = simulator.startRound({
    seed: options.seed ?? 1,
    ballCount: options.ballCount ?? 4,
  });
  return { scheduler, storage, simulator, round };
}

async function joinAs(simulator: SimulatorRoundService, code: string, phone = 'me') {
  const result = await simulator.join(code, phone);
  if (!result.ok) throw new Error(`join failed: ${result.reason}`);
  return result;
}

/** Subscribes and collects every event the session hands out. */
function collect(session: RoundSession) {
  const events: RoundEvent[] = [];
  const unsubscribe = session.subscribe({ onEvents: (batch) => events.push(...batch) });
  return { events, unsubscribe };
}

describe('SimulatorRoundService', () => {
  describe('the score field (Results’ leaderboard)', () => {
    it('hands every phone the same field for the round', async () => {
      const { simulator, round } = setup({ seed: 3 });
      const a = await (await joinAs(simulator, round.joinCode, 'a')).session.scoreField();
      const b = await (await joinAs(simulator, round.joinCode, 'b')).session.scoreField();
      expect(a).not.toBeNull();
      expect(a).toEqual(b);
    });
  });

  describe('playing to the end (dev)', () => {
    it('plays every turn left by the script, and the round ends', async () => {
      const { simulator, round } = setup({ seed: 2, ballCount: 3 });
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      expect(simulator.playToEnd()).toBe(true);
      const game = gameState(round, events, rules);
      expect(game.status).toBe('ended');
      expect(game.scores.every((s) => s.holes.every((h) => h.counted))).toBe(true);
      // Ended by the last ball finishing, not by returning the balls.
      expect(events.some((e) => e.type === 'roundEnded')).toBe(false);
      expect(simulator.playToEnd()).toBe(false);
    });

    it('carries on from turns played by hand', async () => {
      const { simulator, round } = setup({ seed: 2, ballCount: 2 });
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      simulator.playToNextHole();
      simulator.playToEnd();
      expect(gameState(round, events, rules).status).toBe('ended');
    });
  });

  describe('joining', () => {
    it('rejects a wrong join code', async () => {
      const { simulator, round } = setup();
      const wrong = round.joinCode === '0000' ? '0001' : '0000';
      await expect(simulator.join(wrong, 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
      await expect(simulator.join('12ab', 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
    });

    it('rejects every code before a round is started', async () => {
      const simulator = new SimulatorRoundService({ scheduler: createManualScheduler() });
      await expect(simulator.join('1234', 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
    });

    it('joins with the right code and hands out the round', async () => {
      const { simulator, round } = setup();
      const { session, claimedBall } = await joinAs(simulator, ` ${round.joinCode} `);
      expect(session.round).toEqual(round);
      expect(claimedBall).toBeNull();
    });
  });

  describe('autoplay', () => {
    it('waits, paused, until a speed is set', async () => {
      const { simulator, scheduler, round } = setup();
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      scheduler.advance(60 * 60_000);
      expect(events).toEqual([]);
      expect(simulator.getStatus()).toMatchObject({ playing: false, speed: 1 });
    });

    it('plays events in order, each with the next seq', async () => {
      const { simulator, scheduler, round } = setup();
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      simulator.play(1);
      scheduler.advance(5 * 60_000);
      expect(events.length).toBeGreaterThan(5);
      expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));
    });

    it('plays 5× and 20× as many events in the same time', async () => {
      const count = async (speed: 1 | 5 | 20, ms: number) => {
        const { simulator, scheduler, round } = setup({ seed: 3 });
        const { events } = collect((await joinAs(simulator, round.joinCode)).session);
        simulator.play(speed);
        scheduler.advance(ms);
        return events.length;
      };
      const atOne = await count(1, 10 * 60_000);
      expect(atOne).toBeGreaterThan(10);
      await expect(count(5, 2 * 60_000)).resolves.toBe(atOne);
      await expect(count(20, 30_000)).resolves.toBe(atOne);
    });

    it('pauses and picks up where it stopped', async () => {
      const { simulator, scheduler, round } = setup({ seed: 3 });
      const reference = setup({ seed: 3 });
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      const { events: expected } = collect(
        (await joinAs(reference.simulator, reference.round.joinCode)).session,
      );

      simulator.play(1);
      scheduler.advance(3 * 60_000);
      simulator.pause();
      const atPause = events.length;
      scheduler.advance(60 * 60_000);
      expect(events).toHaveLength(atPause);
      simulator.play(1);
      scheduler.advance(2 * 60_000);

      reference.simulator.play(1);
      reference.scheduler.advance(5 * 60_000);
      expect(events).toEqual(expected);
    });

    it('keeps the time already waited when the speed changes', async () => {
      const { simulator, scheduler, round } = setup({ seed: 3 });
      const reference = setup({ seed: 3 });
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      const { events: expected } = collect(
        (await joinAs(reference.simulator, reference.round.joinCode)).session,
      );

      simulator.play(1);
      scheduler.advance(4 * 60_000);
      simulator.play(20);
      scheduler.advance(3_000); // 1 minute at 1×

      reference.simulator.play(1);
      reference.scheduler.advance(5 * 60_000);
      expect(events).toEqual(expected);
    });

    it('lets a phone join late, mid-round, and still pick and name a ball', async () => {
      const { simulator, scheduler, round } = setup({ seed: 3, ballCount: 4 });
      const first = collect((await joinAs(simulator, round.joinCode)).session);
      simulator.play(5);
      scheduler.advance(60_000);
      expect(gameState(round, first.events, rules).status).toBe('playing');

      const { session, claimedBall } = await joinAs(simulator, round.joinCode, 'late');
      expect(claimedBall).toBeNull();
      const { events } = collect(session);
      const claimed = new Set(events.flatMap((e) => (e.type === 'playerJoined' ? [e.ball] : [])));
      const free = round.balls.find((b) => !claimed.has(b.id));
      expect(free).toBeDefined();
      await expect(session.claimBall(free!.id)).resolves.toEqual({ ok: true });
      await expect(session.nameBall(free!.id, 'Jess')).resolves.toEqual({ ok: true });
      const player = gameState(round, events, rules).players.find((p) => p.ball === free!.id);
      expect(player).toMatchObject({ claimed: true, named: true, name: 'Jess' });
    });

    it('steps one event at a time while paused', async () => {
      const { simulator, round } = setup();
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      // The first steps are other phones joining (two events each) until the first tee.
      while (events.every((e) => e.type !== 'ballAtTee')) simulator.step();
      const before = events.length;
      simulator.step();
      expect(events).toHaveLength(before + 1);
      expect(simulator.getStatus()?.playing).toBe(false);
    });

    it('plays a whole round at 20× to the end, with sane scores', async () => {
      const { simulator, scheduler, round } = setup({ seed: 8, ballCount: 5 });
      const { events } = collect((await joinAs(simulator, round.joinCode)).session);
      simulator.play(20);
      scheduler.runAll();

      expect(events.at(-1)?.type).toBe('roundEnded');
      expect(simulator.getStatus()).toMatchObject({ finished: true, endedBy: 'ballsReturned' });
      // A 5-ball round takes under five minutes at 20×.
      expect(scheduler.now()).toBeLessThan(5 * 60_000);

      const state = gameState(round, events, rules);
      expect(state.status).toBe('ended');
      for (const score of state.scores) {
        expect(score.holesPlayed).toBe(18);
        expect(score.total).toBeGreaterThanOrEqual(18);
        expect(score.total).toBeLessThanOrEqual(18 * 9);
      }
      expect(state.ranking).toHaveLength(5);
    });

    it('lets other phones join and name their balls, leaving this phone its seat', async () => {
      let mostJoined = 0;
      for (let seed = 1; seed <= 10; seed++) {
        const { simulator, round } = setup({ seed, ballCount: 6 });
        const { session } = await joinAs(simulator, round.joinCode);
        const { events } = collect(session);
        await session.claimBall(round.balls[0].id);
        while (events.every((e) => e.type !== 'ballAtTee')) simulator.step();

        const joined = events.filter((e) => e.type === 'playerJoined').map((e) => e.ball);
        const named = events.filter((e) => e.type === 'playerNamed').map((e) => e.ball);
        expect(joined[0]).toBe(round.balls[0].id);
        expect(named).toEqual(joined.slice(1));
        expect(new Set(joined).size).toBe(joined.length);
        expect(joined.length).toBeLessThan(6);
        mostJoined = Math.max(mostJoined, joined.length - 1);
      }
      expect(mostJoined).toBeGreaterThanOrEqual(2);
    });
  });

  describe('dev controls', () => {
    it('simulates a phone joining: it claims the first open seat and names it', async () => {
      const { simulator, round } = setup({ ballCount: 2 });
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      await session.claimBall(round.balls[0].id);

      expect(simulator.simulatePhoneJoin()).toBe(round.balls[1].id);
      expect(events.slice(1)).toEqual([
        { type: 'playerJoined', ball: round.balls[1].id, seq: 2 },
        { type: 'playerNamed', ball: round.balls[1].id, name: expect.any(String), seq: 3 },
      ]);
      expect(simulator.simulatePhoneJoin()).toBeNull();
    });

    it('simulates a phone joining on an open seat nobody has named, if there is one', async () => {
      const { simulator, round } = setup({ ballCount: 3 });
      const { session } = await joinAs(simulator, round.joinCode);
      await session.claimBall(round.balls[0].id);
      await session.nameBall(round.balls[1].id, 'Tyler');
      expect(simulator.simulatePhoneJoin()).toBe(round.balls[2].id);
      // Only a named seat is left: it takes that one.
      expect(simulator.simulatePhoneJoin()).toBe(round.balls[1].id);
    });

    it.each(['ballsReturned', 'desk'] as const)(
      'ends the round once (%s) and stops autoplay',
      async (how) => {
        const { simulator, scheduler, round } = setup();
        const { events } = collect((await joinAs(simulator, round.joinCode)).session);
        simulator.play(20);
        scheduler.advance(30_000);
        simulator.endRound(how);
        simulator.endRound(how);
        const ended = events.filter((e) => e.type === 'roundEnded');
        expect(ended).toHaveLength(1);
        expect(events.at(-1)).toBe(ended[0]);

        scheduler.runAll();
        expect(events.at(-1)).toBe(ended[0]);
        expect(simulator.getStatus()).toMatchObject({ finished: true, endedBy: how });
        expect(simulator.step()).toBe(false);
      },
    );

    it('resets: the round is gone and its code no longer joins', async () => {
      const { simulator, storage, round } = setup();
      simulator.reset();
      expect(simulator.getStatus()).toBeNull();
      await expect(simulator.join(round.joinCode, 'me')).resolves.toMatchObject({ ok: false });
      await simulator.flush();
      expect(storage.data.size).toBe(0);
    });

    it('tells the dev panel when its status changes', () => {
      const { simulator } = setup();
      const listener = jest.fn();
      simulator.subscribeStatus(listener);
      simulator.play(5);
      expect(listener).toHaveBeenCalled();
      expect(simulator.getStatus()).toMatchObject({ playing: true, speed: 5 });
    });
  });

  describe('sending', () => {
    it('claims a ball once per phone and per ball', async () => {
      const { simulator, round } = setup();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(simulator, round.joinCode, 'me')).session;
      const other = (await joinAs(simulator, round.joinCode, 'other')).session;
      const { events } = collect(me);

      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(other.claimBall(a)).resolves.toEqual({ ok: false, reason: 'ballTaken' });
      await expect(me.claimBall(b)).resolves.toEqual({ ok: false, reason: 'alreadyClaimed' });
      await expect(me.claimBall('nope')).resolves.toEqual({ ok: false, reason: 'invalid' });
      expect(events).toEqual([{ type: 'playerJoined', ball: a, seq: 1 }]);
    });

    it('releases a ball only for the phone that holds it', async () => {
      const { simulator, round } = setup();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(simulator, round.joinCode, 'me')).session;
      const other = (await joinAs(simulator, round.joinCode, 'other')).session;
      const { events } = collect(me);

      await me.claimBall(a);
      await expect(other.releaseBall(a)).resolves.toEqual({ ok: false, reason: 'notYourBall' });
      await expect(me.releaseBall(b)).resolves.toEqual({ ok: true });
      await expect(me.releaseBall('nope')).resolves.toEqual({ ok: false, reason: 'invalid' });
      await expect(me.releaseBall(a)).resolves.toEqual({ ok: true });
      expect(events.map((e) => e.type)).toEqual(['playerJoined', 'playerReleased']);

      // Free again: another phone can take it, and this phone can take another.
      await expect(other.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(me.claimBall(b)).resolves.toEqual({ ok: true });
      await expect(simulator.join(round.joinCode, 'me')).resolves.toMatchObject({ claimedBall: b });
    });

    it('lets a simulated phone take the next claimed ball first, once', async () => {
      const { simulator, round } = setup();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(simulator, round.joinCode, 'me')).session;
      const { events } = collect(me);

      simulator.stealNextClaim();
      expect(simulator.getStatus()?.stealArmed).toBe(true);
      await expect(me.claimBall(b)).resolves.toEqual({ ok: false, reason: 'ballTaken' });
      expect(events.map((e) => e.type)).toEqual(['playerJoined', 'playerNamed']);
      expect(events[0]).toMatchObject({ ball: b });
      expect(simulator.getStatus()?.stealArmed).toBe(false);

      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
    });

    it('remembers the claimed ball when the phone joins again', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      await session.claimBall(round.balls[2].id);
      await expect(simulator.join(round.joinCode, 'me')).resolves.toMatchObject({
        claimedBall: round.balls[2].id,
      });
    });

    it('names its own ball and open seats, not a ball another phone claimed', async () => {
      const { simulator, round } = setup();
      const [a, b, c] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(simulator, round.joinCode, 'me')).session;
      const other = (await joinAs(simulator, round.joinCode, 'other')).session;
      await me.claimBall(a);
      await other.claimBall(b);
      const { events } = collect(me);

      await expect(me.nameBall(a, ' Mees ')).resolves.toEqual({ ok: true });
      await expect(me.nameBall(c, 'Sam')).resolves.toEqual({ ok: true });
      await expect(me.nameBall(b, 'Nope')).resolves.toEqual({ ok: false, reason: 'notYourBall' });
      expect(events.slice(2)).toEqual([
        { type: 'playerNamed', ball: a, name: 'Mees', seq: 3 },
        { type: 'playerNamed', ball: c, name: 'Sam', seq: 4 },
      ]);
    });

    it('fixes any score and turns down a score that cannot be', async () => {
      const { simulator, round } = setup();
      const ball = round.balls[1].id;
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);

      await expect(session.fixScore(3, ball, 4)).resolves.toEqual({ ok: true });
      // 0 goes out: whether it holds (only while the ball plays the hole) is the game's rule.
      await expect(session.fixScore(3, ball, 0)).resolves.toEqual({ ok: true });
      for (const [hole, strokes] of [
        [3, -1],
        [3, 2.5],
        [99, 3],
      ]) {
        await expect(session.fixScore(hole, ball, strokes)).resolves.toEqual({
          ok: false,
          reason: 'invalid',
        });
      }
      expect(events).toEqual([
        { type: 'scoreFixed', hole: 3, ball, strokes: 4, seq: 1 },
        { type: 'scoreFixed', hole: 3, ball, strokes: 0, seq: 2 },
      ]);
    });
  });

  describe('the coupon', () => {
    /** The first ball holes in one on hole 1. */
    function aceFirstHole(
      simulator: SimulatorRoundService,
      round: { balls: readonly { id: string }[] },
    ) {
      simulator.sense({ type: 'ballAtTee', hole: 1, ball: round.balls[0].id });
      simulator.sense({ type: 'ballHoled', hole: 1, ball: round.balls[0].id });
    }

    it('is turned down before a hole in one has earned it', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      await expect(session.redeemCoupon()).resolves.toEqual({ ok: false, reason: 'noCoupon' });
    });

    it('is redeemed once per round, from any phone', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const other = (await joinAs(simulator, round.joinCode, 'friend')).session;
      const { events } = collect(session);
      aceFirstHole(simulator, round);

      await expect(other.redeemCoupon()).resolves.toEqual({ ok: true });
      await expect(session.redeemCoupon()).resolves.toEqual({
        ok: false,
        reason: 'alreadyRedeemed',
      });
      expect(events.filter((e) => e.type === 'couponRedeemed')).toHaveLength(1);
      expect(gameState(round, events, rules).coupon?.redeemed).toBe(true);
    });

    it('lets the dev panel redeem it as another phone, once', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      expect(simulator.redeemCouponElsewhere()).toBe(false);
      aceFirstHole(simulator, round);
      expect(simulator.getStatus()?.coupon).toBe('waiting');
      expect(simulator.redeemCouponElsewhere()).toBe(true);
      expect(simulator.redeemCouponElsewhere()).toBe(false);
      expect(simulator.getStatus()?.coupon).toBe('redeemed');
      expect(gameState(round, events, rules).coupon?.redeemed).toBe(true);
    });
  });

  describe('playing to the last turn (dev panel)', () => {
    it('plays every turn but the round’s last, so a hole in one can end it', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      expect(simulator.playToLastTurn()).toBe(true);
      const game = gameState(round, events, rules);
      const last = round.course.holes.at(-1)!.number;
      expect(game.status).toBe('playing');
      expect(game.currentHole).toBe(last);
      expect(game.upNext).toEqual([]);
      expect(game.activeBall).not.toBeNull();
      // No hole in one on the way: the coupon is still to win.
      expect(game.holesInOne).toEqual([]);
      // Holing the live ball ends the round.
      simulator.sense({ type: 'ballHoled', hole: last, ball: game.activeBall! });
      expect(gameState(round, events, rules).status).toBe('ended');
      expect(simulator.playToLastTurn()).toBe(false);
    });
  });

  describe('rewinding to before the last hole in one (dev strip)', () => {
    it('has nothing to rewind before a hole in one', () => {
      const { simulator } = setup();
      expect(simulator.rewindLastHoleInOne()).toBeNull();
    });

    it('drops the last hole in one and what came after it, for the same code to join again', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      expect((await session.claimBall(round.balls[1].id)).ok).toBe(true);
      const first = round.balls[0].id;
      simulator.sense({ type: 'ballAtTee', hole: 1, ball: first });
      simulator.sense({ type: 'ballHoled', hole: 1, ball: first });
      simulator.redeemCouponElsewhere();
      const before = simulator.getStatus()!.eventCount;
      simulator.play(5);

      const replay = simulator.rewindLastHoleInOne();
      expect(replay).toEqual({ type: 'ballHoled', hole: 1, ball: first });
      const status = simulator.getStatus()!;
      expect(status.joinCode).toBe(round.joinCode);
      expect(status.playing).toBe(false);
      expect(status.coupon).toBe('none');
      expect(status.eventCount).toBe(before - 2);

      // The old session goes quiet; joining again gives a fresh round with the claim kept.
      await expect(session.redeemCoupon()).resolves.toEqual({ ok: false, reason: 'unreachable' });
      const again = await joinAs(simulator, round.joinCode);
      expect(again.session.round).not.toBe(round);
      expect(again.claimedBall).toBe(round.balls[1].id);
      const { events } = collect(again.session);
      expect(gameState(again.session.round, events, rules).holesInOne).toEqual([]);

      // Sent again, it is a hole in one once more, and earns the coupon again.
      simulator.sense(replay!);
      const game = gameState(again.session.round, events, rules);
      expect(game.holesInOne).toEqual([{ ball: first, hole: 1 }]);
      expect(game.coupon).toEqual({ ball: first, hole: 1, redeemed: false });
    });
  });

  describe('autoplay after playing by hand (dev panel and strip)', () => {
    it('carries on from where the round is, not from the holes already played', async () => {
      const { simulator, round, scheduler } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      expect(simulator.playToLastTurn()).toBe(true);
      const before = events.length;
      const last = round.course.holes.at(-1)!.number;

      simulator.play(20);
      // The script's steps for every earlier hole are skipped: the next one counts.
      const status = simulator.getStatus()!;
      expect(status.playing).toBe(true);
      scheduler.advance(10 * 60_000);
      const played = events
        .slice(before)
        .filter((e) => e.type === 'ballAtTee' || e.type === 'stroke' || e.type === 'ballHoled');
      expect(played.length).toBeGreaterThan(0);
      expect(played.every((e) => 'hole' in e && e.hole === last)).toBe(true);
      expect(gameState(round, events, rules).status).toBe('ended');
    });

    it('steps to the next step that counts', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      simulator.playToNextHole();
      const before = events.length;
      while (events.length === before && simulator.step());
      const next = events
        .slice(before)
        .find((e) => e.type !== 'playerJoined' && e.type !== 'playerNamed');
      if (next && 'hole' in next) expect(next.hole).toBe(2);
    });
  });

  describe('playing to the next hole (dev strip)', () => {
    it('starts the round and plays out the hole, so the next one is up', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      expect(simulator.playToNextHole()).toBe(true);
      let game = gameState(round, events, rules);
      expect(game.status).toBe('playing');
      expect(game.currentHole).toBe(2);
      expect(game.activeBall).not.toBeNull();
      expect(simulator.playToNextHole()).toBe(true);
      game = gameState(round, events, rules);
      expect(game.currentHole).toBe(3);
    });

    it('stops before the round’s last turn on the last hole', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const { events } = collect(session);
      simulator.playToLastTurn();
      expect(simulator.playToNextHole()).toBe(false);
      expect(gameState(round, events, rules).status).toBe('playing');
    });
  });

  describe('taking the coupon back (dev strip)', () => {
    it('has nothing to take back before a hole in one', () => {
      const { simulator } = setup();
      expect(simulator.takeBackCoupon()).toBe(false);
    });

    it('turns the holes in one so far into twos, so the next one earns the coupon again', async () => {
      const { simulator, round } = setup();
      await joinAs(simulator, round.joinCode);
      const [a, b] = round.balls.map((ball) => ball.id);
      simulator.sense({ type: 'ballAtTee', hole: 1, ball: a });
      simulator.sense({ type: 'ballHoled', hole: 1, ball: a });
      simulator.redeemCouponElsewhere();
      expect(simulator.getStatus()?.coupon).toBe('redeemed');

      expect(simulator.takeBackCoupon()).toBe(true);
      expect(simulator.getStatus()?.coupon).toBe('none');
      const again = await joinAs(simulator, round.joinCode);
      expect(again.session.round).not.toBe(round);
      const { events } = collect(again.session);
      let game = gameState(again.session.round, events, rules);
      expect(game.holesInOne).toEqual([]);
      expect(game.coupon).toBeNull();
      expect(game.scores.find((s) => s.ball === a)?.holes[0].strokes).toBe(2);
      expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));

      simulator.sense({ type: 'ballHoled', hole: 1, ball: b });
      game = gameState(again.session.round, events, rules);
      expect(game.coupon).toEqual({ ball: b, hole: 1, redeemed: false });
    });
  });

  describe('subscribing', () => {
    it('hands out every event so far on subscribe, then the new ones', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      await session.claimBall(round.balls[0].id);
      const onConnection = jest.fn();
      const batches: RoundEvent[][] = [];
      session.subscribe({ onEvents: (batch) => batches.push([...batch]), onConnection });
      await session.nameBall(round.balls[0].id, 'Mees');

      expect(batches).toEqual([
        [{ type: 'playerJoined', ball: round.balls[0].id, seq: 1 }],
        [{ type: 'playerNamed', ball: round.balls[0].id, name: 'Mees', seq: 2 }],
      ]);
      expect(onConnection).toHaveBeenCalledWith('connected');
    });

    it('stops after unsubscribe and after close', async () => {
      const { simulator, round } = setup();
      const { session } = await joinAs(simulator, round.joinCode);
      const first = collect(session);
      const second = collect(session);
      first.unsubscribe();
      await session.claimBall(round.balls[0].id);
      expect(first.events).toEqual([]);
      expect(second.events).toHaveLength(1);
      session.close();
      await session.nameBall(round.balls[0].id, 'Mees');
      expect(second.events).toHaveLength(1);
    });
  });

  describe('after a relaunch', () => {
    it('keeps the round on the device: the same code joins the same events and claims', async () => {
      const { simulator, storage, scheduler, round } = setup({ seed: 4 });
      const { session } = await joinAs(simulator, round.joinCode);
      await session.claimBall(round.balls[1].id);
      simulator.play(5);
      scheduler.advance(2 * 60_000);
      const { events: before } = collect(session);
      await simulator.flush();

      const relaunched = new SimulatorRoundService({ scheduler: createManualScheduler(), storage });
      const result = await joinAs(relaunched, round.joinCode);
      const { events: after } = collect(result.session);
      expect(result.claimedBall).toBe(round.balls[1].id);
      expect(after).toEqual(before);
      expect(relaunched.getStatus()).toMatchObject({ joinCode: round.joinCode, speed: 5 });
    });

    it('carries on autoplaying where it was', async () => {
      const { simulator, storage, scheduler, round } = setup({ seed: 4 });
      const { session } = await joinAs(simulator, round.joinCode);
      simulator.play(20);
      scheduler.advance(20_000);
      const done = simulator.getStatus()!.stepsDone;
      await simulator.flush();
      session.close();

      const relaunchedClock = createManualScheduler();
      const relaunched = new SimulatorRoundService({ scheduler: relaunchedClock, storage });
      await relaunched.ready;
      expect(relaunched.getStatus()).toMatchObject({ playing: true, stepsDone: done });
      relaunchedClock.runAll();
      expect(relaunched.getStatus()).toMatchObject({ finished: true });
    });
  });
});
