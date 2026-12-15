import { act } from '@testing-library/react-native';
import { useStore } from 'zustand';

import { createRoundStore, type RoundStore } from '@/round/round-store';
import { memoryStorage } from '@/round/storage';
import type { createManualScheduler } from '@/round/testing/manual-scheduler';
import { setupSimulator } from '@/round/testing/simulator-setup';

import { RoundScreen } from './round-screen';

// Whole-screen runs through a round; the default 5 s is too tight on a busy machine.
jest.setTimeout(30_000);

const rules = { strokeCap: 9 };

export async function setup({ ballCount = 4, seed = 11 } = {}) {
  const { scheduler, controls: simulator, service, round } = setupSimulator({ seed, ballCount });
  const store = createRoundStore({ service, storage: memoryStorage(), rules });
  await store.getState().join(round.joinCode);
  await store.getState().claimBall(round.balls[0].id);
  return { scheduler, simulator, store };
}

export function Connected({
  store,
  covered,
  you,
  onOrder,
  onStats,
}: {
  store: RoundStore;
  covered?: boolean;
  you?: string;
  onOrder?: () => void;
  onStats?: () => void;
}) {
  const game = useStore(store, (s) => s.game);
  const round = useStore(store, (s) => s.round);
  if (!game || !round) return null;
  return (
    <RoundScreen
      game={game}
      round={round}
      onGroup={() => undefined}
      onOrder={onOrder}
      onStats={onStats}
      strokeCap={rules.strokeCap}
      onFix={(fix) => store.getState().fixScore(fix.hole, fix.ball, fix.strokes)}
      covered={covered}
      you={you}
    />
  );
}

/** Runs the simulator's next step and lets the screen's own time catch up with it. */
export async function step(scheduler: ReturnType<typeof createManualScheduler>): Promise<boolean> {
  const before = scheduler.now();
  let ran = 0;
  await act(async () => {
    ran = scheduler.runAll(1);
  });
  await wait(Math.max(1, scheduler.now() - before));
  return ran > 0;
}

/** Lets the screen's own time pass. */
export async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}
