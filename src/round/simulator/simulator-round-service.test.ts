import { gameState, nextRoundOf, type RoundEvent } from '@/domain';

import type { RoundSession } from '../round-service';
import { createManualScheduler } from '../testing/manual-scheduler';
import { collect, joinAs, setupSimulator } from '../testing/simulator-setup';
import { createSimulator } from './create-simulator';

const rules = { strokeCap: 9 };

describe('SimulatorRoundService', () => {
  describe('the score field (Results’ leaderboard)', () => {
    it('hands every phone the same field for the round', async () => {
      const { service, round } = setupSimulator({ seed: 3 });
      const a = await (await joinAs(service, round.joinCode, 'a')).session.scoreField();
      const b = await (await joinAs(service, round.joinCode, 'b')).session.scoreField();
      expect(a).not.toBeNull();
      expect(a).toEqual(b);
    });
  });

  describe('joining', () => {
    it('rejects a wrong join code', async () => {
      const { service, round } = setupSimulator();
      const wrong = round.joinCode === '0000' ? '0001' : '0000';
      await expect(service.join(wrong, 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
      await expect(service.join('12ab', 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
    });

    it('rejects every code before a round is started', async () => {
      const { service } = createSimulator({ scheduler: createManualScheduler() });
      await expect(service.join('1234', 'me')).resolves.toEqual({
        ok: false,
        reason: 'wrongCode',
      });
    });

    it('joins with the right code and hands out the round', async () => {
      const { service, round } = setupSimulator();
      const { session, claimedBall } = await joinAs(service, ` ${round.joinCode} `);
      expect(session.round).toEqual(round);
      expect(claimedBall).toBeNull();
    });
  });

  describe('sending', () => {
    it('claims a ball once per phone and per ball', async () => {
      const { service, round } = setupSimulator();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(service, round.joinCode, 'me')).session;
      const other = (await joinAs(service, round.joinCode, 'other')).session;
      const { events } = collect(me);

      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(other.claimBall(a)).resolves.toEqual({ ok: false, reason: 'ballTaken' });
      await expect(me.claimBall(b)).resolves.toEqual({ ok: false, reason: 'alreadyClaimed' });
      await expect(me.claimBall('nope')).resolves.toEqual({ ok: false, reason: 'invalid' });
      expect(events).toEqual([{ type: 'playerJoined', ball: a, seq: 1 }]);
    });

    it('releases a ball only for the phone that holds it', async () => {
      const { service, round } = setupSimulator();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(service, round.joinCode, 'me')).session;
      const other = (await joinAs(service, round.joinCode, 'other')).session;
      const { events } = collect(me);

      await me.claimBall(a);
      await expect(other.releaseBall(a)).resolves.toEqual({ ok: false, reason: 'notYourBall' });
      await expect(me.releaseBall(b)).resolves.toEqual({ ok: true });
      await expect(me.releaseBall('nope')).resolves.toEqual({ ok: false, reason: 'invalid' });
      await expect(me.releaseBall(a)).resolves.toEqual({ ok: true });
      expect(events.map((e) => e.type)).toEqual(['playerJoined', 'playerReleased']);

      await expect(other.claimBall(a)).resolves.toEqual({ ok: true });
      await expect(me.claimBall(b)).resolves.toEqual({ ok: true });
      await expect(service.join(round.joinCode, 'me')).resolves.toMatchObject({ claimedBall: b });
    });

    it('lets a simulated phone take the next claimed ball first, once', async () => {
      const { service, controls, round } = setupSimulator();
      const [a, b] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(service, round.joinCode, 'me')).session;
      const { events } = collect(me);

      controls.stealNextClaim();
      expect(controls.getStatus()?.stealArmed).toBe(true);
      await expect(me.claimBall(b)).resolves.toEqual({ ok: false, reason: 'ballTaken' });
      expect(events.map((e) => e.type)).toEqual(['playerJoined', 'playerNamed']);
      expect(events[0]).toMatchObject({ ball: b });
      expect(controls.getStatus()?.stealArmed).toBe(false);

      await expect(me.claimBall(a)).resolves.toEqual({ ok: true });
    });

    it('names its own ball and open seats, not a ball another phone claimed', async () => {
      const { service, round } = setupSimulator();
      const [a, b, c] = round.balls.map((ball) => ball.id);
      const me = (await joinAs(service, round.joinCode, 'me')).session;
      const other = (await joinAs(service, round.joinCode, 'other')).session;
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
      const { service, round } = setupSimulator();
      const ball = round.balls[1].id;
      const { session } = await joinAs(service, round.joinCode);
      const { events } = collect(session);

      await expect(session.fixScore(3, ball, 4)).resolves.toEqual({ ok: true });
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

  describe('coupons', () => {
    const refused = (reason: string) => ({ ok: false, reason });

    async function twoAces() {
      const setup = setupSimulator();
      const { session } = await joinAs(setup.service, setup.round.joinCode);
      const { events } = collect(session);
      for (const { id: ball } of setup.round.balls.slice(0, 2)) {
        setup.controls.sense({ type: 'ballAtTee', hole: 1, ball });
        setup.controls.sense({ type: 'ballHoled', hole: 1, ball });
      }
      const coupons = () => gameState(setup.round, events, rules).coupons;
      const [first, second] = coupons().map((c) => c.id);
      return { ...setup, events, coupons, first, second };
    }

    it('redeems the coupons an order uses all or none, each once across phones', async () => {
      const { service, events, coupons, first, second } = await twoAces();
      await expect(service.redeemCoupon([])).resolves.toEqual(refused('noCoupon'));
      await expect(service.redeemCoupon([second, 'unknown'])).resolves.toEqual(refused('noCoupon'));
      await expect(service.redeemCoupon([first])).resolves.toEqual({ ok: true });
      await expect(service.redeemCoupon([second, first])).resolves.toEqual(
        refused('alreadyRedeemed'),
      );
      expect(coupons().map((c) => c.redeemed)).toEqual([true, false]);
      await expect(service.redeemCoupon([second])).resolves.toEqual({ ok: true });
      expect(events.filter((e) => e.type === 'couponRedeemed')).toHaveLength(2);
    });

    it('keeps a coupon after its round, when the same code opens another', async () => {
      const { service, controls, storage, first, second } = await twoAces();
      await service.redeemCoupon([first]);
      controls.endRound('desk');
      controls.startRound();
      await service.flush();

      const relaunched = createSimulator({ scheduler: createManualScheduler(), storage });
      await expect(relaunched.service.redeemCoupon([first])).resolves.toEqual(
        refused('alreadyRedeemed'),
      );
      await expect(relaunched.service.redeemCoupon([second])).resolves.toEqual({ ok: true });
    });

    it('forgets every coupon on a reset, earlier rounds’ too', async () => {
      const { service, controls, first } = await twoAces();
      controls.startRound();
      controls.reset();
      await expect(service.redeemCoupon([first])).resolves.toEqual(refused('noCoupon'));
    });

    it('lets the dev panel redeem the oldest waiting one as another phone', async () => {
      const { controls, coupons } = await twoAces();
      expect(controls.getStatus()?.coupons).toEqual({ waiting: 2, redeemed: 0 });
      expect(controls.redeemCouponElsewhere()).toBe(true);
      expect(coupons().map((c) => c.redeemed)).toEqual([true, false]);
      expect(controls.redeemCouponElsewhere()).toBe(true);
      expect(controls.redeemCouponElsewhere()).toBe(false);
      expect(controls.getStatus()?.coupons).toEqual({ waiting: 0, redeemed: 2 });
    });
  });

  describe('subscribing', () => {
    it('hands out every event so far on subscribe, then the new ones', async () => {
      const { service, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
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
      const { service, round } = setupSimulator();
      const { session } = await joinAs(service, round.joinCode);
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

  describe('the next round on a day pass', () => {
    const playersOf = (session: RoundSession) =>
      gameState(session.round, collect(session).events, rules).players;

    it('opens one next round for every phone that asks, with the same balls, seats and names', async () => {
      const { service, controls, round } = setupSimulator({ venue: 'par', seed: 4 });
      const [red, blue] = round.balls.map((ball) => ball.id);
      const a = (await joinAs(service, round.joinCode, 'a')).session;
      const b = (await joinAs(service, round.joinCode, 'b')).session;
      await a.claimBall(red);
      await a.nameBall(red, 'Mees');
      await b.claimBall(blue);
      controls.playToEnd();
      const before = playersOf(a);
      const { events: heard } = collect(b);

      const first = await a.nextRound();
      const second = await b.nextRound();
      if (!first.ok || !second.ok) throw new Error('no next round');
      const next = first.session.round;
      expect(round.dayPass).toBe(true);
      expect(second.session.round.id).toBe(next.id);
      expect(next.id).not.toBe(round.id);
      expect(next).toMatchObject({ joinCode: round.joinCode, balls: round.balls, dayPass: true });
      expect([first.claimedBall, second.claimedBall]).toEqual([red, blue]);
      expect(playersOf(first.session)).toEqual(before);
      expect(heard.at(-1)).toMatchObject({ type: 'nextRoundStarted', round: next.id });
      expect((await joinAs(service, round.joinCode, 'a')).session.round.id).toBe(next.id);
    });

    it('turns it down on a round that isn’t a day pass, or once the balls are back', async () => {
      const cync = setupSimulator();
      const notDayPass = (await joinAs(cync.service, cync.round.joinCode)).session;
      await expect(notDayPass.nextRound()).resolves.toEqual({ ok: false, reason: 'invalid' });

      const par = setupSimulator({ venue: 'par' });
      const returned = (await joinAs(par.service, par.round.joinCode)).session;
      par.controls.endRound('ballsReturned');
      await expect(returned.nextRound()).resolves.toEqual({ ok: false, reason: 'invalid' });
    });

    it('opens from the dev panel as another phone, and keeps its balls after a relaunch', async () => {
      const { service, controls, storage, round } = setupSimulator({ venue: 'par', seed: 4 });
      const { events: heard } = collect((await joinAs(service, round.joinCode)).session);
      expect(controls.startNextRoundElsewhere()).toBe(true);
      const next = nextRoundOf(heard);
      await service.flush();

      const relaunched = createSimulator({ scheduler: createManualScheduler(), storage });
      const { session } = await joinAs(relaunched.service, round.joinCode);
      expect(next).not.toBeNull();
      expect(session.round).toMatchObject({ id: next, balls: round.balls });
    });
  });

  describe('after a relaunch', () => {
    it('keeps the round on the device: the same code joins the same events and claims', async () => {
      const { service, controls, storage, scheduler, round } = setupSimulator({ seed: 4 });
      const { session } = await joinAs(service, round.joinCode);
      await session.claimBall(round.balls[1].id);
      controls.play(5);
      scheduler.advance(2 * 60_000);
      const { events: before } = collect(session);
      await service.flush();

      const relaunched = createSimulator({ scheduler: createManualScheduler(), storage });
      const result = await joinAs(relaunched.service, round.joinCode);
      const { events: after } = collect(result.session);
      expect(result.claimedBall).toBe(round.balls[1].id);
      expect(result.session.round.id).toBe(round.id);
      expect(after).toEqual(before);
      expect(relaunched.controls.getStatus()).toMatchObject({ joinCode: round.joinCode, speed: 5 });
    });

    it('keeps a 9-hole round 9 holes', async () => {
      const { service, storage, round } = setupSimulator({ seed: 4, holes: 9 });
      await joinAs(service, round.joinCode);
      await service.flush();

      const relaunched = createSimulator({ scheduler: createManualScheduler(), storage });
      const result = await joinAs(relaunched.service, round.joinCode);
      expect(result.session.round.course.holes).toHaveLength(9);
      expect(relaunched.controls.getStatus()).toMatchObject({ holes: 9 });
    });

    it('carries on autoplaying where it was', async () => {
      const { service, controls, storage, scheduler, round } = setupSimulator({ seed: 4 });
      const { session } = await joinAs(service, round.joinCode);
      controls.play(20);
      scheduler.advance(20_000);
      const done = controls.getStatus()!.stepsDone;
      await service.flush();
      session.close();

      const relaunchedClock = createManualScheduler();
      const relaunched = createSimulator({ scheduler: relaunchedClock, storage });
      await relaunched.service.ready;
      expect(relaunched.controls.getStatus()).toMatchObject({ playing: true, stepsDone: done });
      relaunchedClock.runAll();
      expect(relaunched.controls.getStatus()).toMatchObject({ finished: true });
    });
  });
});
