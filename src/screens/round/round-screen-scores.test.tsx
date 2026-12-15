import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/copy';
import { setScoresShown } from '@/navigation/round-page';
import { providersFor } from '@/testing/providers';

import { Connected, live, sense, setup, turn, wait } from './round-screen-harness';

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

const scoresTab = () => screen.getByRole('tab', { name: 'Scores' });
const scorecard = 'Scorecard, hole 1 of 18';

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('RoundScreen before the round', () => {
  it('has no Scores tab: the right tab opens Course stats, and the rows take no tap', async () => {
    const onStats = jest.fn();
    const { store } = await setup({ ballCount: 2 });
    await render(<Connected store={store} onStats={onStats} />, { wrapper: providersFor() });
    expect(screen.queryByRole('tab', { name: 'Scores' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Hole 1,/ })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Stats' }));
    expect(onStats).toHaveBeenCalledTimes(1);
  });
});

describe('RoundScreen, Scores', () => {
  let ctx: Awaited<ReturnType<typeof live>>;
  beforeEach(async () => {
    ctx = await live({ ballCount: 2, strokes: 1, onStats: jest.fn() });
  });

  const openScores = async () => {
    await fireEvent.press(scoresTab());
    await wait(400);
  };

  it('takes the right tab once the round is on; the ring goes back to the hole', async () => {
    expect(screen.queryByRole('tab', { name: 'Stats' })).toBeNull();
    expect(screen.queryByLabelText(scorecard)).toBeNull();
    expect(scoresTab().props.accessibilityState).toMatchObject({ selected: false });

    await openScores();
    expect(screen.getByLabelText(scorecard)).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Hole 1, being played: Blue 1 so far/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: copy.round.scores })).toBeOnTheScreen();
    expect(scoresTab().props.accessibilityState).toMatchObject({ selected: true });
    // The hole's list and the pen are hidden from VoiceOver while Scores shows.
    expect(screen.queryByLabelText('Players on hole 1')).toBeNull();
    expect(screen.queryByRole('button', { name: copy.round.fixScore })).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: copy.round.backToHole(1) }));
    await wait(400);
    expect(screen.queryByLabelText(scorecard)).toBeNull();
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();
  });

  it('after Order over Scores, the centre comes back to the hole', async () => {
    await openScores();
    await ctx.view.rerender(<Connected store={ctx.store} covered />);
    await act(async () => {
      setScoresShown(false);
      ctx.view.rerender(<Connected store={ctx.store} />);
    });
    await wait(400);
    expect(screen.queryByLabelText(scorecard)).toBeNull();
    expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();
  });

  it('vs par shows each finished hole against par, and the title says so', async () => {
    await sense(
      ctx.simulator,
      { type: 'stroke', hole: 1, ball: ctx.first },
      { type: 'ballHoled', hole: 1, ball: ctx.first },
    );
    await openScores();
    expect(screen.getByLabelText(/^Hole 1, being played: Blue 2,/)).toBeOnTheScreen();

    const vsPar = () => screen.getByRole('togglebutton', { name: copy.round.vsParButton });
    await fireEvent.press(vsPar());
    await wait(400);
    expect(screen.getByLabelText(/^Hole 1, being played: Blue even par,/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: copy.round.vsPar })).toBeOnTheScreen();
    expect(vsPar().props.accessibilityState).toMatchObject({ checked: true });
  });

  it('a played row opens the hole picker on that hole; holes not reached take no tap', async () => {
    const second = ctx.store.getState().round!.balls[1].id;
    await sense(
      ctx.simulator,
      { type: 'ballHoled', hole: 1, ball: ctx.first },
      ...turn(1, second, 2),
    );
    await wait(1500);
    expect(ctx.store.getState().game!.currentHole).toBe(2);

    await openScores();
    expect(screen.queryByRole('button', { name: /^Hole 3: / })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Hole 1: / }));
    await wait(400);
    expect(screen.queryByLabelText('Scorecard, hole 2 of 18')).toBeNull();
    expect(screen.getByRole('button', { name: copy.round.holeTitle(1, true) })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: copy.round.fix.done })).toBeOnTheScreen();
  });
});
