import { act, render } from '@testing-library/react-native';
import { useStore } from 'zustand';

import type { GlideScreen } from '@/components/motion';
import { createRoundStore, type RoundStore } from '@/round/round-store';
import { memoryStorage } from '@/round/storage';
import type { createManualScheduler } from '@/round/testing/manual-scheduler';
import { setupSimulator } from '@/round/testing/simulator-setup';
import { providersFor } from '@/testing/providers';

import { RoundScreen } from './round-screen';
import { useRoundExit } from './use-round-exit';

const rules = { strokeCap: 9 };
const glide = { go: (_dir: number, navigate: () => void) => navigate() } as unknown as GlideScreen;

export async function setup({ ballCount = 4, seed = 11 } = {}) {
  const { scheduler, controls: simulator, service, round } = setupSimulator({ seed, ballCount });
  const store = createRoundStore({ service, storage: memoryStorage(), rules });
  await store.getState().join(round.joinCode);
  await store.getState().claimBall(round.balls[0].id);
  return { scheduler, simulator, store };
}

type Simulator = Awaited<ReturnType<typeof setup>>['simulator'];
type SensorEvent = Parameters<Simulator['sense']>[0];

/** Senses the events in one go: the screen catches up once, as after a burst from the course. */
export async function sense(simulator: Simulator, ...events: SensorEvent[]) {
  await act(async () => events.forEach((event) => simulator.sense(event)));
}

/** A turn on the tee: `strokes` putts, then holed unless `holed` is false. */
export function turn(hole: number, ball: string, strokes: number, holed = true): SensorEvent[] {
  const putts = Array.from({ length: strokes }, () => ({ type: 'stroke', hole, ball }) as const);
  return [
    { type: 'ballAtTee', hole, ball },
    ...putts,
    ...(holed ? [{ type: 'ballHoled', hole, ball } as const] : []),
  ];
}

/** The round on and on screen: the first ball on hole 1 with `strokes` so far, the landing done. */
export async function live({
  ballCount = 3,
  strokes = 2,
  ...props
}: { ballCount?: number; strokes?: number } & Omit<Parameters<typeof Connected>[0], 'store'> = {}) {
  const ctx = await setup({ ballCount });
  const view = await render(<Connected store={ctx.store} {...props} />, {
    wrapper: providersFor(),
  });
  const first = ctx.store.getState().round!.balls[0].id;
  await sense(ctx.simulator, { type: 'ballAtTee', hole: 1, ball: first });
  await sense(ctx.simulator, ...turn(1, first, strokes, false).slice(1));
  await wait(2000);
  return { ...ctx, first, view };
}

export function Connected({
  store,
  covered,
  onOrder,
  onStats,
}: {
  store: RoundStore;
  covered?: boolean;
  onOrder?: () => void;
  onStats?: () => void;
}) {
  const game = useStore(store, (s) => s.game);
  const round = useStore(store, (s) => s.round);
  const exit = useRoundExit({ ended: game?.status === 'ended', focused: true, glide });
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
      {...exit}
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
