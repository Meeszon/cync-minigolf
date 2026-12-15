import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { setScoresShown } from '@/navigation/round-page';
import { providersFor } from '@/testing/providers';

import { FIX_COPY, ROUND_COPY } from './round-copy';
import { Connected, setup, wait } from './round-screen-harness';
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

describe('RoundScreen, Scores', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    dialCalls.length = 0;
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const scoresTab = () => screen.getByRole('tab', { name: 'Scores' });

  it('has no Scores tab before the round; once on, it opens Scores and the ring goes back', async () => {
    const { simulator, store } = await setup({ ballCount: 4 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Hole 1,/ })).toBeNull();

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await wait(2000);
    expect(screen.queryByLabelText('Scorecard, hole 1 of 18')).toBeNull();
    expect(scoresTab().props.accessibilityState).toMatchObject({ selected: false });

    await fireEvent.press(scoresTab());
    await wait(400);
    expect(screen.getByLabelText('Scorecard, hole 1 of 18')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Hole 1, being played: Blue 1 so far/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: ROUND_COPY.scores })).toBeOnTheScreen();
    expect(scoresTab().props.accessibilityState).toMatchObject({ selected: true });
    // The hole's list and the pen are hidden from VoiceOver while Scores shows.
    expect(screen.queryByLabelText('Players on hole 1')).toBeNull();
    expect(screen.queryByRole('button', { name: ROUND_COPY.fixScore })).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: ROUND_COPY.backToHole(1) }));
    await wait(400);
    expect(screen.queryByLabelText('Scorecard, hole 1 of 18')).toBeNull();
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();
  });

  it('before the round, the right tab opens Course stats; once on, it is Scores', async () => {
    const onStats = jest.fn();
    const { simulator, store } = await setup({ ballCount: 4 });
    await render(<Connected store={store} onStats={onStats} />, { wrapper: providersFor() });
    await fireEvent.press(screen.getByRole('tab', { name: 'Stats' }));
    expect(onStats).toHaveBeenCalledTimes(1);

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await wait(2000);
    expect(screen.queryByRole('tab', { name: 'Stats' })).toBeNull();
    expect(scoresTab()).toBeOnTheScreen();
  });

  it('after Order over Scores, the centre comes back to the hole', async () => {
    const { simulator, store } = await setup({ ballCount: 4 });
    const view = await render(<Connected store={store} />, { wrapper: providersFor() });
    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await wait(2000);
    await fireEvent.press(scoresTab());
    await wait(400);

    await view.rerender(<Connected store={store} covered />);
    await act(async () => {
      setScoresShown(false);
      view.rerender(<Connected store={store} />);
    });
    await wait(400);
    expect(screen.queryByLabelText('Scorecard, hole 1 of 18')).toBeNull();
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();
  });

  it('vs par shows each finished hole against par, and the title says so', async () => {
    const { simulator, store } = await setup({ ballCount: 4 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
    await wait(2000);
    await fireEvent.press(scoresTab());
    await wait(400);
    expect(screen.getByLabelText(/^Hole 1, being played: Blue 2,/)).toBeOnTheScreen();

    const vsPar = () => screen.getByRole('togglebutton', { name: ROUND_COPY.vsParButton });
    await fireEvent.press(vsPar());
    await wait(400);
    expect(screen.getByLabelText(/^Hole 1, being played: Blue even par,/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: ROUND_COPY.vsPar })).toBeOnTheScreen();
    expect(vsPar().props.accessibilityState).toMatchObject({ checked: true });
  });

  it('a played row opens the hole picker on that hole; holes not reached take no tap', async () => {
    const { simulator, store } = await setup({ ballCount: 2 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    const balls = store.getState().round!.balls.map((b) => b.id);
    for (const ball of balls) {
      await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball }));
      await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball }));
      await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball }));
      await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball }));
      await wait(2000);
    }
    expect(store.getState().game!.currentHole).toBe(2);

    await fireEvent.press(scoresTab());
    await wait(400);
    expect(screen.queryByRole('button', { name: /^Hole 3: / })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Hole 1: / }));
    await wait(400);
    expect(screen.queryByLabelText('Scorecard, hole 2 of 18')).toBeNull();
    expect(screen.getByRole('button', { name: ROUND_COPY.holeTitle(1, true) })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: FIX_COPY.done })).toBeOnTheScreen();
  });
});
