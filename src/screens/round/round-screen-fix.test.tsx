import { fireEvent, screen } from '@testing-library/react-native';

import { t } from '@/copy';
import { haptics } from '@/components/motion/haptics';

import { live, sense, turn, wait } from './round-screen-harness';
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

const { coupon } = roundMocks;

describe('RoundScreen, the hole picker', () => {
  const onOrder = jest.fn();
  let ctx: Awaited<ReturnType<typeof live>>;
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    ctx = await live({ onOrder });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const strokes = (hole = 1) =>
    ctx.store
      .getState()
      .game!.scores.find((s) => s.ball === ctx.first)!
      .holes.find((h) => h.hole === hole)!;
  const decrement = () =>
    fireEvent(screen.getByLabelText(/^Blue, hole 1/), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
  const check = () => screen.queryByRole('button', { name: copy.round.fix.done });
  const openFix = async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
  };

  it('opens from the pen; the check takes its place and sends the fix on close', async () => {
    await openFix();
    expect(check()).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: copy.round.fixScore })).toBeNull();
    expect(screen.getByText(copy.round.fix.useSteppers)).toBeOnTheScreen();

    await decrement();
    // Nothing is sent until the picker closes.
    expect(strokes()).toMatchObject({ strokes: 2, fixed: false });
    expect(haptics.tap).not.toHaveBeenCalled();

    await fireEvent.press(check()!);
    await wait(400);
    expect(strokes()).toMatchObject({ strokes: 1, fixed: true });
    expect(haptics.tap).toHaveBeenCalledTimes(1);
    expect(check()).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.fixScore })).toBeOnTheScreen();
  });

  it('the title opens and closes it, sending on close', async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.round.holeTitle(1, false) }));
    await wait(400);
    expect(check()).toBeOnTheScreen();
    await decrement();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.holeTitle(1, true) }));
    await wait(400);
    expect(check()).toBeNull();
    expect(strokes()).toMatchObject({ strokes: 1, fixed: true });
  });

  it.each([
    ['the ring', copy.round.backToHole(1), 'Players on hole 1'],
    ['the Scores tab', 'Scores', 'Scorecard, hole 1 of 18'],
  ])('%s closes it and sends', async (_way, tab, shown) => {
    await openFix();
    await decrement();
    await fireEvent.press(screen.getByRole('tab', { name: tab }));
    await wait(400);
    expect(check()).toBeNull();
    expect(strokes()).toMatchObject({ strokes: 1, fixed: true });
    expect(screen.getByLabelText(shown)).toBeOnTheScreen();
  });

  it('the X closes it and sends nothing; the next open starts from the game', async () => {
    await openFix();
    expect(screen.queryByRole('button', { name: copy.round.group })).toBeNull();
    await decrement();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fix.cancel }));
    await wait(400);
    expect(check()).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.group })).toBeOnTheScreen();
    expect(strokes()).toMatchObject({ strokes: 2, fixed: false });
    expect(haptics.tap).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    expect(screen.getByLabelText('Blue, hole 1: 2 strokes')).toBeOnTheScreen();
  });

  it('Order works while open: it sends the fix, closes it and opens Order', async () => {
    await openFix();
    await decrement();
    await fireEvent.press(screen.getByRole('tab', { name: 'Order food and drinks' }));
    await wait(400);
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(check()).toBeNull();
    expect(strokes()).toMatchObject({ strokes: 1, fixed: true });
  });

  it('follows the game while open: a new stroke shows on a stepper nobody touched', async () => {
    await openFix();
    await sense(ctx.simulator, { type: 'stroke', hole: 1, ball: ctx.first });
    expect(screen.getByLabelText('Blue, hole 1: 3 strokes')).toBeOnTheScreen();
  });

  it('past hole 1, asks to swipe back for an earlier hole', async () => {
    const others = ctx.store
      .getState()
      .round!.balls.slice(1)
      .map((b) => b.id);
    await sense(
      ctx.simulator,
      { type: 'ballHoled', hole: 1, ball: ctx.first },
      ...others.flatMap((ball) => turn(1, ball, 2)),
      { type: 'ballAtTee', hole: 2, ball: ctx.first },
    );
    await wait(1500);
    await openFix();
    expect(screen.getByText(`Swipe ${copy.round.fix.swipeBack.rest}`)).toBeOnTheScreen();
  });
});

describe('RoundScreen, the pen over the coupon', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    coupon.waits = true;
    coupon.keptPlaying = 0;
  });
  afterEach(() => {
    coupon.waits = false;
    jest.useRealTimers();
  });

  it('is Keep playing: the hole picker does not open', async () => {
    const { simulator, first } = await live({ strokes: 0 });
    await sense(simulator, { type: 'ballHoled', hole: 1, ball: first });
    expect(screen.getByText(`Moment: coupon for ${first}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: copy.round.fixScore }));
    await wait(400);
    expect(coupon.keptPlaying).toBe(1);
    expect(screen.queryByRole('button', { name: copy.round.fix.done })).toBeNull();
  });
});
