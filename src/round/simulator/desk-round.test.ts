import { createManualScheduler } from '../testing/manual-scheduler';
import { collect, joinAs } from '../testing/simulator-setup';
import { createSimulator } from './create-simulator';
import { DESK_ROUND_DEFAULTS, deskRoundFrom } from './desk-round';
import type { DeskRound } from './types';

describe('deskRoundFrom', () => {
  it('takes the defaults when nothing is set', () => {
    expect(deskRoundFrom({})).toEqual(DESK_ROUND_DEFAULTS);
  });

  it('reads a code, a speed and a seed', () => {
    expect(deskRoundFrom({ joinCode: ' 4321 ', speed: '20', seed: '7' })).toEqual({
      joinCode: '4321',
      ballCount: DESK_ROUND_DEFAULTS.ballCount,
      speed: 20,
      seed: 7,
    });
  });

  it('ignores a value it cannot use', () => {
    expect(deskRoundFrom({ joinCode: '12a4', speed: '3', seed: 'x' })).toEqual(DESK_ROUND_DEFAULTS);
    expect(deskRoundFrom({ joinCode: '12345', seed: ' ' })).toEqual(DESK_ROUND_DEFAULTS);
  });
});

describe('the desk round', () => {
  const desk: DeskRound = { joinCode: '1234', ballCount: 4, speed: 5, seed: 9 };
  const setup = () => {
    const scheduler = createManualScheduler();
    return { scheduler, ...createSimulator({ scheduler, deskRound: desk }) };
  };

  it('is open at its code before anything else happens', async () => {
    const { service } = setup();
    const { session } = await joinAs(service, '1234');
    expect(session.round.joinCode).toBe('1234');
    expect(session.round.balls).toHaveLength(4);
    await expect(service.join('9999', 'me')).resolves.toEqual({ ok: false, reason: 'wrongCode' });
  });

  it('starts playing at its speed once a phone claims a ball, not before', async () => {
    const { service, controls } = setup();
    const { session } = await joinAs(service, '1234');
    expect(controls.getStatus()?.playing).toBe(false);
    await session.claimBall(session.round.balls[0].id);
    expect(controls.getStatus()).toMatchObject({ playing: true, speed: 5 });
  });

  it('is the same round for every phone until it ends, then a fresh one', async () => {
    const { service, controls } = setup();
    const first = (await joinAs(service, '1234', 'a')).session;
    await first.claimBall(first.round.balls[0].id);
    const again = await joinAs(service, '1234', 'a');
    expect(again.claimedBall).toBe(first.round.balls[0].id);

    controls.endRound('ballsReturned');
    const next = await joinAs(service, '1234', 'a');
    expect(next.claimedBall).toBeNull();
    expect(controls.getStatus()).toMatchObject({ endedBy: null, stepsDone: 0, playing: false });
  });

  it('opens a fresh round for every receipt code, and the one already open for its own code', async () => {
    const { service, controls } = setup();
    const first = (await joinAs(service, '4824', 'a')).session;
    await first.claimBall(first.round.balls[0].id);
    expect(controls.getStatus()).toMatchObject({ joinCode: '4824', playing: true });

    const next = await joinAs(service, '3115', 'a');
    expect(next.session.round.joinCode).toBe('3115');
    expect(next.claimedBall).toBeNull();
    await next.session.claimBall(next.session.round.balls[0].id);
    expect(controls.getStatus()).toMatchObject({ joinCode: '3115', playing: true });
  });

  it("is at the venue its code's first digit names, with that venue's courses", async () => {
    const holes = [{ number: 1, par: 2 }];
    const parCourses = [
      { id: 'fern', holes },
      { id: 'slate', holes },
    ];
    const { service } = createSimulator({
      scheduler: createManualScheduler(),
      deskRound: desk,
      courses: (venue) => (venue === 'par' ? parCourses : []),
    });
    const par = (await joinAs(service, '2002')).session.round;
    expect(par).toMatchObject({ venue: 'par', courses: parCourses });
    const cync = (await joinAs(service, '1234')).session.round;
    expect(cync.venue).toBe('cync');
    expect(cync.courses).toBeUndefined();
    await expect(service.join('5005', 'me')).resolves.toEqual({ ok: false, reason: 'wrongCode' });
  });

  it('has the 2 to 6 balls its receipt code names, also for a day pass’s next round', async () => {
    const { service } = setup();
    const ballsOf = async (code: string) =>
      (await joinAs(service, code)).session.round.balls.length;
    expect(await ballsOf('2002')).toBe(2);
    expect(await ballsOf('2125')).toBe(4);
    expect(await ballsOf('3047')).toBe(6);

    const { session } = await joinAs(service, '2046');
    const next = await session.nextRound();
    expect(next).toMatchObject({ ok: true, session: { round: { balls: { length: 6 } } } });
  });

  it('leaves a round started from the dev tools paused', async () => {
    const { service, controls } = setup();
    const round = controls.startRound({ seed: 3 });
    const { session } = await joinAs(service, round.joinCode);
    await session.claimBall(round.balls[0].id);
    expect(controls.getStatus()?.playing).toBe(false);
  });
});

describe('the simulator in demo mode', () => {
  const desk: DeskRound = { joinCode: '1234', ballCount: 4, speed: 1, seed: 2 };
  const setup = (demo: boolean) =>
    createSimulator({ scheduler: createManualScheduler(), deskRound: desk, demo });

  it('starts no autoplay when a phone claims a ball', async () => {
    const { service, controls } = setup(true);
    const { session } = await joinAs(service, '1234');
    await session.claimBall(session.round.balls[0].id);
    expect(controls.getStatus()?.playing).toBe(false);
  });

  it('lets autoplay add no phones, so the other balls keep their colours', async () => {
    const joinsBy = async (demo: boolean) => {
      const { service, controls } = setup(demo);
      const { session } = await joinAs(service, '1234');
      const { events } = collect(session);
      controls.playToEnd();
      return events.filter((e) => e.type === 'playerJoined' || e.type === 'playerNamed');
    };
    expect(await joinsBy(false)).not.toEqual([]);
    expect(await joinsBy(true)).toEqual([]);
  });

  it('lets autoplay go straight to the first tee, without the wait for phones it adds none of', async () => {
    const firstTeeBy = async (demo: boolean) => {
      const scheduler = createManualScheduler();
      const { service, controls } = createSimulator({ scheduler, deskRound: desk, demo });
      const { events } = collect((await joinAs(service, '1234')).session);
      controls.play(1);
      scheduler.advance(10_000);
      return events.some((e) => e.type === 'ballAtTee');
    };
    expect(await firstTeeBy(false)).toBe(false);
    expect(await firstTeeBy(true)).toBe(true);
  });
});
