import { createRoundStore } from '@/round/round-store';
import { createSimulator } from '@/round/simulator';
import { memoryStorage } from '@/round/storage';
import { createManualScheduler } from '@/round/testing/manual-scheduler';

import { createStatsStore, followRounds, PHONE_ROUNDS_KEY } from './stats-store';
import type { PhoneRound } from './types';

const NOW = new Date(2026, 11, 14, 20, 0).getTime();

const saved: PhoneRound = {
  id: 'cync:1111@1',
  venueId: 'cync',
  joinCode: '1111',
  endedAt: NOW - 60 * 60 * 1000,
  players: [{ name: 'Mees', color: 'Blue', vsPar: 3, holesInOne: 0, you: true }],
};

describe('createStatsStore', () => {
  it('loads the rounds kept on the phone', async () => {
    const storage = memoryStorage({ [PHONE_ROUNDS_KEY]: JSON.stringify([saved]) });
    const stats = createStatsStore(storage);
    await stats.keep({ ...saved, id: 'x', joinCode: '2222', endedAt: NOW }, NOW);
    expect(stats.getState().phoneRounds.map((r) => r.joinCode)).toEqual(['1111', '2222']);
    expect(JSON.parse(storage.data.get(PHONE_ROUNDS_KEY)!)).toHaveLength(2);
  });
});

describe('followRounds', () => {
  it('keeps the round once it is over, and still has it after the phone leaves it', async () => {
    const scheduler = createManualScheduler();
    const { service, controls } = createSimulator({ scheduler });
    const rounds = createRoundStore({ service, storage: memoryStorage(), rules: { strokeCap: 9 } });
    const stats = createStatsStore(memoryStorage());
    followRounds(
      rounds,
      stats,
      () => 'cync',
      () => NOW,
    );

    const { joinCode: code } = controls.startRound({ seed: 3, ballCount: 2, holes: 9 });
    await rounds.getState().join(code);
    expect(stats.getState().phoneRounds).toEqual([]);

    controls.playToEnd();
    scheduler.runAll();
    await Promise.resolve();
    expect(rounds.getState().game?.status).toBe('ended');
    await rounds.getState().leave();
    await Promise.resolve();

    const [kept] = stats.getState().phoneRounds;
    expect(kept.joinCode).toBe(code);
    expect(kept.players).toHaveLength(2);
    expect(stats.getState().phoneRounds).toHaveLength(1);
  });
});
