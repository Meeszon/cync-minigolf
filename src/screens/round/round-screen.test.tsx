import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useStore } from 'zustand';

import { createRoundStore, type RoundStore } from '@/round/round-store';
import { SimulatorRoundService } from '@/round/simulator';
import { memoryStorage } from '@/round/storage';
import { createManualScheduler } from '@/round/testing/manual-scheduler';
import { providersFor } from '@/testing/providers';

import { INSTRUCTION_COPY } from './instruction-sheet';
import { ROUND_COPY, RoundScreen } from './round-screen';

// Skia (the balls, the ground) is native: the dial is a stand-in that records what it was told.
const mockDialCalls: { kind: 'place' | 'roll' | 'spin' | 'glyphs'; seat: number }[] = [];
const dialCalls = mockDialCalls;
jest.mock('@/components/dial/ball-dial', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    BallDial: React.forwardRef(function FakeDial(_props: unknown, ref: React.Ref<unknown>) {
      React.useImperativeHandle(ref, () => ({
        place: (seat: number) => mockDialCalls.push({ kind: 'place', seat }),
        roll: (seat: number) => mockDialCalls.push({ kind: 'roll', seat }),
        spin: (seat: number) => mockDialCalls.push({ kind: 'spin', seat }),
        glyphs: (seat: number) => mockDialCalls.push({ kind: 'glyphs', seat }),
      }));
      return null;
    }),
  };
});
jest.mock('@/components/ball', () => ({ glyphPrint: () => null, useBallArt: () => null }));
jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

const rules = { strokeCap: 9 };

async function setup({ ballCount = 4, seed = 11 } = {}) {
  const scheduler = createManualScheduler();
  const simulator = new SimulatorRoundService({ scheduler, strokeCap: rules.strokeCap });
  const round = simulator.startRound({ seed, ballCount });
  const store = createRoundStore({ service: simulator, storage: memoryStorage(), rules });
  await store.getState().join(round.joinCode);
  await store.getState().claimBall(round.balls[0].id);
  return { scheduler, simulator, store };
}

function Connected({ store }: { store: RoundStore }) {
  const game = useStore(store, (s) => s.game);
  const round = useStore(store, (s) => s.round);
  if (!game || !round) return null;
  return <RoundScreen game={game} round={round} onGroup={() => undefined} />;
}

/** Runs the simulator's next step and lets the screen's own time catch up with it. */
async function step(scheduler: ReturnType<typeof createManualScheduler>): Promise<boolean> {
  const before = scheduler.now();
  let ran = 0;
  await act(async () => {
    ran = scheduler.runAll(1);
  });
  await wait(Math.max(1, scheduler.now() - before));
  return ran > 0;
}

/** Lets the screen's own time pass. */
async function wait(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('RoundScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    dialCalls.length = 0;
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits for the first ball, with the instruction sheet coming up, then Got it and the (i)', async () => {
    const { store } = await setup();
    await render(<Connected store={store} />, { wrapper: providersFor() });
    expect(screen.getByText(ROUND_COPY.wait)).toBeOnTheScreen();
    expect(screen.getByText('Hole 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Round not started, hole 1 of 18')).toBeOnTheScreen();
    // Every ball waits under the screen.
    expect(dialCalls.filter((c) => c.kind === 'place')).toHaveLength(4);

    await wait(420);
    await fireEvent.press(screen.getByRole('button', { name: INSTRUCTION_COPY.button }));
    await wait(600);
    await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.info }));
    expect(screen.getByRole('button', { name: INSTRUCTION_COPY.button })).toBeOnTheScreen();
  });

  it('starts the round: the sheet goes down, then the first ball lands on the tee', async () => {
    const { simulator, store } = await setup({ ballCount: 3 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    await wait(500);
    expect(screen.getByRole('button', { name: INSTRUCTION_COPY.button })).toBeOnTheScreen();
    dialCalls.length = 0;

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    // The sheet goes down at once; the ball waits 280 ms for it.
    expect(screen.queryByRole('button', { name: INSTRUCTION_COPY.button })).toBeNull();
    // Until the sheet is down nothing else changes (the walkthrough's tee → teeGo).
    expect(screen.getByText(ROUND_COPY.wait)).toBeOnTheScreen();
    await wait(279);
    expect(dialCalls).toEqual([]);
    await wait(1);
    // Put at next up, then 40 ms later it rolls onto the tee (and the next ball round to next up).
    expect(dialCalls.filter((c) => c.kind !== 'glyphs')).toEqual([{ kind: 'place', seat: 0 }]);
    await wait(40);
    expect(dialCalls.filter((c) => c.kind === 'roll').map((c) => c.seat)).toEqual([0, 1]);
    // The line under the tee goes (hidden from VoiceOver as it fades).
    expect(screen.queryByText(ROUND_COPY.wait)).toBeNull();

    // A putt tumbles the live ball.
    dialCalls.length = 0;
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    expect(dialCalls).toEqual([
      { kind: 'glyphs', seat: 0 },
      { kind: 'spin', seat: 0 },
    ]);
    // Holed: the turn passes, three balls roll (in, off, and round to next up).
    dialCalls.length = 0;
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
    expect(
      dialCalls
        .filter((c) => c.kind === 'roll')
        .map((c) => c.seat)
        .sort(),
    ).toEqual([0, 1, 2]);
    // Holed in 1 on a par 2: its row shows −1.
    expect(screen.getByText('−1')).toBeOnTheScreen();
  });

  it('plays a whole round at 20× through Round not started and In round', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { scheduler, simulator, store } = await setup({ ballCount: 4, seed: 23 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    await act(async () => simulator.play(20));

    let sawLive = false;
    let steps = 0;
    while ((await step(scheduler)) && steps < 5000) {
      steps++;
      const game = store.getState().game!;
      if (game.status !== 'playing' || !game.activeBall) continue;
      sawLive = true;
      // The header follows the hole being played; the list has every player.
      expect(screen.getByText(`Hole ${game.currentHole}`)).toBeOnTheScreen();
      const live = game.players.find((p) => p.ball === game.activeBall)!;
      expect(screen.getAllByText(live.name).length).toBeGreaterThanOrEqual(1);
    }
    await wait(2000);

    expect(sawLive).toBe(true);
    expect(store.getState().game!.status).toBe('ended');
    // The landing put the first ball at next up and rolled it in; turns rolled balls round; putts
    // tumbled the live ball.
    expect(dialCalls.filter((c) => c.kind === 'roll').length).toBeGreaterThan(18 * 4);
    expect(dialCalls.filter((c) => c.kind === 'spin').length).toBeGreaterThan(18 * 4);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  }, 120_000);

  it('swaps Hole ⇄ Scores from the title or the nav ring once the round is on', async () => {
    const { simulator, store } = await setup({ ballCount: 4 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    // Before the round neither is a switch.
    expect(screen.queryByRole('button', { name: 'Hole 1, show scores' })).toBeNull();

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await wait(2000);
    expect(screen.queryByLabelText('Scorecard, hole 1 of 18')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Hole 1, show scores' }));
    await wait(400);
    expect(screen.getByLabelText('Scorecard, hole 1 of 18')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Hole 1, being played: Blue 1 so far/)).toBeOnTheScreen();
    // The hole's list is hidden from VoiceOver while Scores shows.
    expect(screen.queryByLabelText('Players on hole 1')).toBeNull();

    // The ring takes you back.
    await fireEvent.press(screen.getByRole('tab', { name: 'Scores, show hole 1' }));
    await wait(400);
    expect(screen.queryByLabelText('Scorecard, hole 1 of 18')).toBeNull();
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();
  });

  it('comes in live for a round that is already on (joined late, relaunched)', async () => {
    const { scheduler, simulator, store } = await setup({ ballCount: 3, seed: 5 });
    await act(async () => simulator.play(20));
    // Play into the round before the screen comes in.
    while (store.getState().game!.status === 'notStarted') await step(scheduler);
    for (let i = 0; i < 12; i++) await step(scheduler);
    dialCalls.length = 0;
    await render(<Connected store={store} />, { wrapper: providersFor() });
    // No landing: every ball is put in its place, nothing rolls in.
    expect(dialCalls.filter((c) => c.kind === 'place')).toHaveLength(3);
    expect(dialCalls.filter((c) => c.kind === 'roll')).toHaveLength(0);
    // No instruction sheet: the round is on.
    await wait(1000);
    expect(screen.queryByRole('button', { name: ROUND_COPY.info })).toBeNull();
    const game = store.getState().game!;
    expect(screen.getByText(`Hole ${game.currentHole}`)).toBeOnTheScreen();
  });
});
