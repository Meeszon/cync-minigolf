import { createFakeNetwork } from '@/backend/fake-network';

import { RECONNECT } from './backoff';
import { JOIN_CODE_KEY, createRoundStore } from './round-store';
import { createSimulator } from './simulator';
import { memoryStorage } from './storage';
import { createManualScheduler } from './testing/manual-scheduler';

const full = () => 1;

function setup() {
  const scheduler = createManualScheduler();
  const network = createFakeNetwork();
  const { service, controls } = createSimulator({ scheduler, network });
  const round = controls.startRound({ seed: 5, ballCount: 4 });
  const storage = memoryStorage();
  const store = createRoundStore({
    service,
    storage,
    rules: { strokeCap: 9 },
    scheduler,
    random: full,
  });
  const drop = () => network.setState({ online: false });
  const restore = () => network.setState({ online: true });
  return { scheduler, controls, round, storage, store, drop, restore };
}

async function playing() {
  const s = setup();
  await s.store.getState().join(s.round.joinCode);
  s.controls.play(20);
  s.scheduler.advance(20_000);
  s.controls.pause();
  return s;
}

describe('the round store when the connection drops', () => {
  it('keeps the round as last seen while reconnecting', async () => {
    const { store, controls, drop } = await playing();
    const before = store.getState();
    drop();
    controls.playToNextHole();

    const now = store.getState();
    expect(now.connection).toBe('reconnecting');
    expect(now.joinStatus).toBe('joined');
    expect(now.events).toBe(before.events);
    expect(now.game).toBe(before.game);
  });

  it('catches up in one go before it says it is connected again', async () => {
    const { store, controls, scheduler, drop, restore } = await playing();
    drop();
    controls.playToNextHole();
    const missed = controls.getStatus()!.eventCount;
    const seen: { events: number; connection: string }[] = [];
    store.subscribe((s, was) => {
      if (s.events !== was.events || s.connection !== was.connection) {
        seen.push({ events: s.events.length, connection: s.connection });
      }
    });

    restore();
    scheduler.advance(RECONNECT.online);
    expect(seen).toEqual([
      { events: missed, connection: 'reconnecting' },
      { events: missed, connection: 'connected' },
    ]);
  });

  it('keeps trying, further apart, until the network is back', async () => {
    const { store, scheduler, drop, restore } = await playing();
    drop();
    scheduler.advance(10 * 60_000);
    expect(store.getState().connection).toBe('reconnecting');

    restore();
    scheduler.advance(RECONNECT.online);
    expect(store.getState().connection).toBe('connected');
  });

  it('turns sends down at once while reconnecting, and sends again once back', async () => {
    const { store, controls, scheduler, drop, restore } = await playing();
    const ball = store.getState().round!.balls[0].id;
    const events = controls.getStatus()!.eventCount;
    drop();

    await expect(store.getState().fixScore(1, ball, 3)).resolves.toEqual({
      ok: false,
      reason: 'unreachable',
    });
    await expect(store.getState().nameBall(ball, 'Sam')).resolves.toMatchObject({ ok: false });
    expect(controls.getStatus()!.eventCount).toBe(events);

    restore();
    scheduler.advance(RECONNECT.online);
    await expect(store.getState().fixScore(1, ball, 3)).resolves.toEqual({ ok: true });
  });

  it('says a join cannot reach the round, and does not retry it', async () => {
    const { store, scheduler, round, drop, restore } = setup();
    drop();
    await expect(store.getState().join(round.joinCode)).resolves.toBe('unreachable');
    restore();
    scheduler.advance(60_000);
    await Promise.resolve();
    expect(store.getState().joinStatus).toBe('unreachable');
  });

  it('resumes a saved round once it can reach it, staying on Join meanwhile', async () => {
    const { store, storage, scheduler, round, drop, restore } = setup();
    await storage.setItem(JOIN_CODE_KEY, round.joinCode);
    drop();
    await expect(store.getState().resume()).resolves.toBe('unreachable');

    const statuses: string[] = [];
    store.subscribe((s, was) => s.joinStatus !== was.joinStatus && statuses.push(s.joinStatus));
    scheduler.advance(5_000);
    await flush();
    expect(store.getState().joinStatus).toBe('unreachable');

    restore();
    scheduler.advance(RECONNECT.max);
    await flush();
    expect(store.getState()).toMatchObject({ joinStatus: 'joined', connection: 'connected' });
    expect(statuses).toEqual(['joined']);
  });
});

async function flush() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}
