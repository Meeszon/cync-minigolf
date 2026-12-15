import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/copy';
import { haptics } from '@/components/motion/haptics';
import type { RoundStore } from '@/round/round-store';
import { providersFor } from '@/testing/providers';

import { Connected, setup, wait } from './round-screen-harness';
import { roundMocks } from './round-screen-mocks';

const copy = t();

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

const { dialCalls, coupon } = roundMocks;

describe('RoundScreen, the hole picker', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    dialCalls.length = 0;
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  /** The round on, Blue (first) on hole 1 with two strokes. */
  async function live({ onOrder }: { onOrder?: () => void } = {}) {
    const ctx = await setup({ ballCount: 3 });
    await render(<Connected store={ctx.store} onOrder={onOrder} />, { wrapper: providersFor() });
    const first = ctx.store.getState().round!.balls[0].id;
    await act(async () => ctx.simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await act(async () => ctx.simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await act(async () => ctx.simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await wait(2000);
    return { ...ctx, first };
  }
  const strokesOf = (store: RoundStore, ball: string, hole: number) =>
    store
      .getState()
      .game!.scores.find((s) => s.ball === ball)!
      .holes.find((h) => h.hole === hole)!;
  const decrement = (label: RegExp) =>
    fireEvent(screen.getByLabelText(label), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
  const check = () => screen.queryByRole('button', { name: copy.round.fix.done });

  it('opens from the pen; the check takes its place and sends the fix on close', async () => {
    const { store, first } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
    expect(check()).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: copy.round.fixScore })).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.holeTitle(1, true) })).toBeOnTheScreen();

    await decrement(/^Blue, hole 1/);
    // Nothing is sent until the picker closes.
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 2, fixed: false });
    expect(haptics.tap).not.toHaveBeenCalled();

    await fireEvent.press(check()!);
    await wait(400);
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
    expect(haptics.tap).toHaveBeenCalledTimes(1);
    expect(check()).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.fixScore })).toBeOnTheScreen();
  });

  it('the title opens and closes it, sending on close', async () => {
    const { store, first } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.holeTitle(1, false) }));
    await wait(400);
    expect(check()).toBeOnTheScreen();
    await decrement(/^Blue, hole 1/);
    await fireEvent.press(screen.getByRole('button', { name: copy.round.holeTitle(1, true) }));
    await wait(400);
    expect(check()).toBeNull();
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
  });

  it('the ring closes it and sends; so does the Scores tab, which then shows Scores', async () => {
    const { store, first } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await decrement(/^Blue, hole 1/);
    await fireEvent.press(screen.getByRole('tab', { name: copy.round.backToHole(1) }));
    await wait(400);
    expect(check()).toBeNull();
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await decrement(/^Blue, hole 1/);
    await fireEvent.press(screen.getByRole('tab', { name: 'Scores' }));
    await wait(400);
    expect(check()).toBeNull();
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 0, fixed: true });
    expect(screen.getByLabelText('Scorecard, hole 1 of 18')).toBeOnTheScreen();
  });

  it('the X closes it and sends nothing; Group is back in its place', async () => {
    const { store, first } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
    expect(screen.queryByRole('button', { name: copy.round.group })).toBeNull();
    await decrement(/^Blue, hole 1/);
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fix.cancel }));
    await wait(400);
    expect(check()).toBeNull();
    expect(screen.queryByRole('button', { name: copy.round.fix.cancel })).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.group })).toBeOnTheScreen();
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 2, fixed: false });
    expect(haptics.tap).not.toHaveBeenCalled();

    // The next open starts from the game, not the dropped draft.
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    expect(screen.getByLabelText('Blue, hole 1: 2 strokes')).toBeOnTheScreen();
  });

  it('Order works while open: it sends the fix, closes it and opens Order', async () => {
    const onOrder = jest.fn();
    const { store, first } = await live({ onOrder });
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await decrement(/^Blue, hole 1/);
    await fireEvent.press(screen.getByTestId('nav-order'));
    await wait(400);
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(check()).toBeNull();
    expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
  });

  it('captions the hole being played: the steppers on hole 1, then Swipe back', async () => {
    const { simulator, store } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
    expect(screen.getByText(copy.round.fix.useSteppers)).toBeOnTheScreen();
    expect(screen.queryByText(/Playing now/)).toBeNull();
    await fireEvent.press(check()!);

    const balls = store.getState().round!.balls.map((b) => b.id);
    for (const [i, ball] of balls.entries()) {
      if (i > 0) {
        await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball }));
        await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball }));
        await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball }));
      }
      await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball }));
    }
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 2, ball: balls[0] }));
    await wait(2000);
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
    expect(screen.getByText(`Swipe ${copy.round.fix.swipeBack.rest}`)).toBeOnTheScreen();
  });

  it('follows the game while open: a new stroke shows on a stepper nobody touched', async () => {
    const { simulator, first } = await live();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    expect(screen.getByLabelText('Blue, hole 1: 3 strokes')).toBeOnTheScreen();
  });

  it('takes the pen over the coupon as Keep playing: the hole picker does not open', async () => {
    coupon.waits = true;
    coupon.keptPlaying = 0;
    try {
      const { simulator, store } = await setup({ ballCount: 3 });
      await render(<Connected store={store} />, { wrapper: providersFor() });
      const first = store.getState().round!.balls[0].id;
      await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
      await wait(2000);
      await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
      expect(screen.getByText(`Moment: coupon for ${first}`)).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
      await wait(400);
      expect(coupon.keptPlaying).toBe(1);
      expect(screen.queryByRole('button', { name: copy.round.fix.done })).toBeNull();
    } finally {
      coupon.waits = false;
    }
  });
});
