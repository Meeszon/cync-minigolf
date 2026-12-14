import { gameState } from '@/domain';

import { roundCourses } from '@/venue/course';
import { venues } from '@/venue/venues';

import { createManualScheduler } from '../testing/manual-scheduler';
import { collect, joinAs, setupSimulator } from '../testing/simulator-setup';
import { createSimulator } from './create-simulator';

const rules = { strokeCap: 9 };

describe('SimulatorControls', () => {
  describe('playing to the end (dev)', () => {
    it('plays every turn left by the script, and the round ends', async () => {
      const { service, controls, round } = setupSimulator({ seed: 2, ballCount: 3 });
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      expect(controls.playToEnd()).toBe(true);
      const game = gameState(round, events, rules);
      expect(game.status).toBe('ended');
      expect(game.scores.every((s) => s.holes.every((h) => h.counted))).toBe(true);
      // Ended by the last ball finishing, not by returning the balls.
      expect(events.some((e) => e.type === 'roundEnded')).toBe(false);
      expect(controls.playToEnd()).toBe(false);
    });

    it('carries on from turns played by hand', async () => {
      const { service, controls, round } = setupSimulator({ seed: 2, ballCount: 2 });
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      controls.playToNextHole();
      controls.playToEnd();
      expect(gameState(round, events, rules).status).toBe('ended');
    });
  });

  describe('autoplay', () => {
    it('waits, paused, until a speed is set', async () => {
      const { service, controls, scheduler, round } = setupSimulator();
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      scheduler.advance(60 * 60_000);
      expect(events).toEqual([]);
      expect(controls.getStatus()).toMatchObject({ playing: false, speed: 1 });
    });

    it('plays events in order, each with the next seq', async () => {
      const { service, controls, scheduler, round } = setupSimulator();
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      controls.play(1);
      scheduler.advance(5 * 60_000);
      expect(events.length).toBeGreaterThan(5);
      expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));
    });

    it('plays 5× and 20× as many events in the same time', async () => {
      const count = async (speed: 1 | 5 | 20, ms: number) => {
        const { service, controls, scheduler, round } = setupSimulator({ seed: 3 });
        const { events } = collect((await joinAs(service, round.joinCode)).session);
        controls.play(speed);
        scheduler.advance(ms);
        return events.length;
      };
      const atOne = await count(1, 10 * 60_000);
      expect(atOne).toBeGreaterThan(10);
      await expect(count(5, 2 * 60_000)).resolves.toBe(atOne);
      await expect(count(20, 30_000)).resolves.toBe(atOne);
    });

    it('pauses and picks up where it stopped', async () => {
      const { service, controls, scheduler, round } = setupSimulator({ seed: 3 });
      const reference = setupSimulator({ seed: 3 });
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      const { events: expected } = collect(
        (await joinAs(reference.service, reference.round.joinCode)).session,
      );

      controls.play(1);
      scheduler.advance(3 * 60_000);
      controls.pause();
      const atPause = events.length;
      scheduler.advance(60 * 60_000);
      expect(events).toHaveLength(atPause);
      controls.play(1);
      scheduler.advance(2 * 60_000);

      reference.controls.play(1);
      reference.scheduler.advance(5 * 60_000);
      expect(events).toEqual(expected);
    });

    it('keeps the time already waited when the speed changes', async () => {
      const { service, controls, scheduler, round } = setupSimulator({ seed: 3 });
      const reference = setupSimulator({ seed: 3 });
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      const { events: expected } = collect(
        (await joinAs(reference.service, reference.round.joinCode)).session,
      );

      controls.play(1);
      scheduler.advance(4 * 60_000);
      controls.play(20);
      scheduler.advance(3_000); // 1 minute at 1×

      reference.controls.play(1);
      reference.scheduler.advance(5 * 60_000);
      expect(events).toEqual(expected);
    });

    it('lets a phone join late, mid-round, and still pick and name a ball', async () => {
      const { service, controls, scheduler, round } = setupSimulator({ seed: 3, ballCount: 4 });
      const first = collect((await joinAs(service, round.joinCode)).session);
      controls.play(5);
      scheduler.advance(60_000);
      expect(gameState(round, first.events, rules).status).toBe('playing');

      const { session, claimedBall } = await joinAs(service, round.joinCode, 'late');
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
      const { service, controls, round } = setupSimulator();
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      // The first steps are other phones joining (two events each) until the first tee.
      while (events.every((e) => e.type !== 'ballAtTee')) controls.step();
      const before = events.length;
      controls.step();
      expect(events).toHaveLength(before + 1);
      expect(controls.getStatus()?.playing).toBe(false);
    });

    it('plays a whole round at 20× to the end, with sane scores', async () => {
      const { service, controls, scheduler, round } = setupSimulator({ seed: 8, ballCount: 5 });
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      controls.play(20);
      scheduler.runAll();

      expect(events.at(-1)?.type).toBe('roundEnded');
      expect(controls.getStatus()).toMatchObject({ finished: true, endedBy: 'ballsReturned' });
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

    it('plays a whole 9-hole round to the end and the balls returned', async () => {
      const { service, controls, scheduler, round } = setupSimulator({ seed: 8, holes: 9 });
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      expect(round.course.holes).toHaveLength(9);
      expect(controls.getStatus()).toMatchObject({ holes: 9 });
      controls.play(20);
      scheduler.runAll();

      expect(events.at(-1)?.type).toBe('roundEnded');
      const state = gameState(round, events, rules);
      expect(state.status).toBe('ended');
      expect(state.ballsReturned).toBe(true);
      for (const score of state.scores) expect(score.holesPlayed).toBe(9);
    });

    it('lets other phones join and name their balls, leaving this phone its seat', async () => {
      let mostJoined = 0;
      for (let seed = 1; seed <= 10; seed++) {
        const { service, controls, round } = setupSimulator({ seed, ballCount: 6 });
        const { session } = await joinAs(service, round.joinCode);
        const { events } = collect(session);
        await session.claimBall(round.balls[0].id);
        while (events.every((e) => e.type !== 'ballAtTee')) controls.step();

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
      const { service, controls, round } = setupSimulator({ ballCount: 2 });
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      await session.claimBall(round.balls[0].id);

      expect(controls.simulatePhoneJoin()).toBe(round.balls[1].id);
      expect(events.slice(1)).toEqual([
        { type: 'playerJoined', ball: round.balls[1].id, seq: 2 },
        { type: 'playerNamed', ball: round.balls[1].id, name: expect.any(String), seq: 3 },
      ]);
      expect(controls.simulatePhoneJoin()).toBeNull();
    });

    it('simulates a phone joining on an open seat nobody has named, if there is one', async () => {
      const { service, controls, round } = setupSimulator({ ballCount: 3 });
      const { session } = await joinAs(service, round.joinCode);
      await session.claimBall(round.balls[0].id);
      await session.nameBall(round.balls[1].id, 'Tyler');
      expect(controls.simulatePhoneJoin()).toBe(round.balls[2].id);
      // Only a named seat is left: it takes that one.
      expect(controls.simulatePhoneJoin()).toBe(round.balls[1].id);
    });

    it.each(['ballsReturned', 'desk'] as const)(
      'ends the round once (%s) and stops autoplay',
      async (how) => {
        const { service, controls, scheduler, round } = setupSimulator();
        const { events } = collect((await joinAs(service, round.joinCode)).session);
        controls.play(20);
        scheduler.advance(30_000);
        controls.endRound(how);
        controls.endRound(how);
        const ended = events.filter((e) => e.type === 'roundEnded');
        expect(ended).toHaveLength(1);
        expect(events.at(-1)).toBe(ended[0]);

        scheduler.runAll();
        expect(events.at(-1)).toBe(ended[0]);
        expect(controls.getStatus()).toMatchObject({ finished: true, endedBy: how });
        expect(controls.step()).toBe(false);
      },
    );

    it('resets: the round is gone and its code no longer joins', async () => {
      const { service, controls, storage, round } = setupSimulator();
      controls.reset();
      expect(controls.getStatus()).toBeNull();
      await expect(service.join(round.joinCode, 'me')).resolves.toMatchObject({ ok: false });
      await service.flush();
      expect(storage.data.size).toBe(0);
    });

    it('tells the dev panel when its status changes', () => {
      const { controls } = setupSimulator();
      const listener = jest.fn();
      controls.subscribeStatus(listener);
      controls.play(5);
      expect(listener).toHaveBeenCalled();
      expect(controls.getStatus()).toMatchObject({ playing: true, speed: 5 });
    });
  });

  describe('playing to the last turn (dev panel)', () => {
    it('plays every turn but the round’s last, so a hole in one can end it', async () => {
      const { service, controls, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      expect(controls.playToLastTurn()).toBe(true);
      const game = gameState(round, events, rules);
      const last = round.course.holes.at(-1)!.number;
      expect(game.status).toBe('playing');
      expect(game.currentHole).toBe(last);
      expect(game.upNext).toEqual([]);
      expect(game.activeBall).not.toBeNull();
      // No hole in one on the way: the coupon is still to win.
      expect(game.holesInOne).toEqual([]);
      // Holing the live ball ends the round.
      controls.sense({ type: 'ballHoled', hole: last, ball: game.activeBall! });
      expect(gameState(round, events, rules).status).toBe('ended');
      expect(controls.playToLastTurn()).toBe(false);
    });
  });

  describe('the dev turn controls on a 9-hole round', () => {
    it('play to the next hole, to the last turn on hole 9, and to the end', async () => {
      const { service, controls, round } = setupSimulator({ seed: 2, ballCount: 3, holes: 9 });
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      controls.playToNextHole();
      expect(gameState(round, events, rules).currentHole).toBe(2);
      expect(controls.playToLastTurn()).toBe(true);
      const game = gameState(round, events, rules);
      expect(game).toMatchObject({ status: 'playing', currentHole: 9, upNext: [] });
      expect(controls.playToEnd()).toBe(true);
      const ended = gameState(round, events, rules);
      expect(ended.status).toBe('ended');
      for (const score of ended.scores) expect(score.holesPlayed).toBe(9);
    });
  });

  describe('rewinding to before the last hole in one (dev strip)', () => {
    it('has nothing to rewind before a hole in one', () => {
      const { controls } = setupSimulator();
      expect(controls.rewindLastHoleInOne()).toBeNull();
    });

    it('drops the last hole in one and what came after it, for the same code to join again', async () => {
      const { service, controls, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      expect((await session.claimBall(round.balls[1].id)).ok).toBe(true);
      const first = round.balls[0].id;
      controls.sense({ type: 'ballAtTee', hole: 1, ball: first });
      controls.sense({ type: 'ballHoled', hole: 1, ball: first });
      controls.redeemCouponElsewhere();
      const before = controls.getStatus()!.eventCount;
      controls.play(5);

      const replay = controls.rewindLastHoleInOne();
      expect(replay).toEqual({ type: 'ballHoled', hole: 1, ball: first });
      const status = controls.getStatus()!;
      expect(status.joinCode).toBe(round.joinCode);
      expect(status.playing).toBe(false);
      expect(status.coupon).toBe('none');
      expect(status.eventCount).toBe(before - 2);

      // The old session goes quiet; joining again gives a fresh round with the claim kept.
      await expect(session.redeemCoupon()).resolves.toEqual({ ok: false, reason: 'unreachable' });
      const again = await joinAs(service, round.joinCode);
      expect(again.session.round).not.toBe(round);
      expect(again.claimedBall).toBe(round.balls[1].id);
      const { events } = collect(again.session);
      expect(gameState(again.session.round, events, rules).holesInOne).toEqual([]);

      // Sent again, it is a hole in one once more, and earns the coupon again.
      controls.sense(replay!);
      const game = gameState(again.session.round, events, rules);
      expect(game.holesInOne).toEqual([{ ball: first, hole: 1 }]);
      expect(game.coupon).toEqual({ ball: first, hole: 1, redeemed: false });
    });
  });

  describe('autoplay after playing by hand (dev panel and strip)', () => {
    it('carries on from where the round is, not from the holes already played', async () => {
      const { service, controls, round, scheduler } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      expect(controls.playToLastTurn()).toBe(true);
      const before = events.length;
      const last = round.course.holes.at(-1)!.number;

      controls.play(20);
      // The script's steps for every earlier hole are skipped: the next one counts.
      const status = controls.getStatus()!;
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
      const { service, controls, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      controls.playToNextHole();
      const before = events.length;
      while (events.length === before && controls.step());
      const next = events
        .slice(before)
        .find((e) => e.type !== 'playerJoined' && e.type !== 'playerNamed');
      if (next && 'hole' in next) expect(next.hole).toBe(2);
    });
  });

  describe('playing to the next hole (dev strip)', () => {
    it('starts the round and plays out the hole, so the next one is up', async () => {
      const { service, controls, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      expect(controls.playToNextHole()).toBe(true);
      let game = gameState(round, events, rules);
      expect(game.status).toBe('playing');
      expect(game.currentHole).toBe(2);
      expect(game.activeBall).not.toBeNull();
      // Every ball was put on the tee at its turn; the next hole waits for its first ball.
      for (const ball of round.balls) {
        const tee = { type: 'ballAtTee', hole: 1, ball: ball.id };
        expect(events.filter((e) => e.type === 'ballAtTee' && e.ball === ball.id)).toEqual([
          expect.objectContaining(tee),
        ]);
      }
      expect(game.activeOnTee).toBe(false);
      expect(controls.playToNextHole()).toBe(true);
      game = gameState(round, events, rules);
      expect(game.currentHole).toBe(3);
    });

    it('stops before the round’s last turn on the last hole', async () => {
      const { service, controls, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);
      controls.playToLastTurn();
      expect(controls.playToNextHole()).toBe(false);
      expect(gameState(round, events, rules).status).toBe('playing');
    });
  });

  describe('taking the coupon back (dev strip)', () => {
    it('has nothing to take back before a hole in one', () => {
      const { controls } = setupSimulator();
      expect(controls.takeBackCoupon()).toBe(false);
    });

    it('turns the holes in one so far into twos, so the next one earns the coupon again', async () => {
      const { service, controls, round } = setupSimulator();
      await joinAs(service, round.joinCode);
      const [a, b] = round.balls.map((ball) => ball.id);
      controls.sense({ type: 'ballAtTee', hole: 1, ball: a });
      controls.sense({ type: 'ballHoled', hole: 1, ball: a });
      controls.redeemCouponElsewhere();
      expect(controls.getStatus()?.coupon).toBe('redeemed');

      expect(controls.takeBackCoupon()).toBe(true);
      expect(controls.getStatus()?.coupon).toBe('none');
      const again = await joinAs(service, round.joinCode);
      expect(again.session.round).not.toBe(round);
      const { events } = collect(again.session);
      let game = gameState(again.session.round, events, rules);
      expect(game.holesInOne).toEqual([]);
      expect(game.coupon).toBeNull();
      expect(game.scores.find((s) => s.ball === a)?.holes[0].strokes).toBe(2);
      expect(events.map((e) => e.seq)).toEqual(events.map((_, i) => i + 1));

      controls.sense({ type: 'ballHoled', hole: 1, ball: b });
      game = gameState(again.session.round, events, rules);
      expect(game.coupon).toEqual({ ball: b, hole: 1, redeemed: false });
    });
  });

  describe('on PAR', () => {
    function setupPar(holes: 9 | 18 = 18) {
      let picked: string | null = 'slate';
      const { service, controls } = createSimulator({
        scheduler: createManualScheduler(),
        courses: () => roundCourses(venues.par),
        pickedCourse: () => picked,
      });
      const round = controls.startRound({ seed: 3, ballCount: 2, holes });
      return { service, controls, round, pick: (id: string) => (picked = id) };
    }

    it('makes the round with the venue’s courses, cut to the holes asked for', () => {
      const { round } = setupPar(9);
      expect(round.courses?.map((c) => [c.id, c.holes.length])).toEqual([
        ['fern', 9],
        ['slate', 9],
      ]);
      expect(round.course).toBe(round.courses?.[0]);
    });

    it('puts a sensor event without a course on the course the group is on', async () => {
      const { service, controls, round, pick } = setupPar();
      const { events } = collect((await joinAs(service, round.joinCode)).session);
      controls.sense({ type: 'ballAtTee', hole: 1, ball: round.balls[0].id });
      pick('fern');
      controls.sense({ type: 'stroke', hole: 1, ball: round.balls[0].id });
      controls.sense({ type: 'ballAtTee', hole: 1, ball: round.balls[1].id, course: 'fern' });
      controls.sense({ type: 'stroke', hole: 1, ball: round.balls[1].id });
      expect(events.map((e) => 'course' in e && e.course)).toEqual([
        'slate',
        'slate',
        'fern',
        'fern',
      ]);
    });
  });
});
