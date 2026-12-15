import { act, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { Connected, setup, step, wait } from './round-screen-harness';
import { roundMocks } from './round-screen-mocks';

jest.mock(
  '@/components/dial/ball-dial',
  () => jest.requireActual('./round-screen-mocks').roundMocks.ballDial,
);
jest.mock('@/components/ball', () => ({ glyphPrint: () => null, useBallArt: () => null }));
jest.mock(
  './hole-in-one/hole-in-one-layer',
  () => jest.requireActual('./round-screen-mocks').roundMocks.holeInOneLayer,
);
jest.mock(
  '@/components/motion/haptics',
  () => jest.requireActual('./round-screen-mocks').roundMocks.haptics,
);
jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('expo-router', () => jest.requireActual('./round-screen-mocks').roundMocks.expoRouter);

const { dialCalls } = roundMocks;

// Plays all 18 holes on screen, so it runs for minutes.
jest.setTimeout(300_000);

describe('RoundScreen, a whole round', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    dialCalls.length = 0;
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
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
});
