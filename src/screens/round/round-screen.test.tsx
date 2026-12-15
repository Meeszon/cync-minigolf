import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { roundHaptics } from '@/components/motion/haptics';
import { HELP_BUTTON_LABEL } from '@/components/sheet/help-sheet';
import { providersFor } from '@/testing/providers';

import { INSTRUCTION_COPY } from './header/instruction-sheet';
import { ROUND_COPY } from './round-copy';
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

describe('RoundScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    dialCalls.length = 0;
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits for the first ball, with the instruction sheet coming up, then Got it and the ?', async () => {
    const { store } = await setup();
    await render(<Connected store={store} />, { wrapper: providersFor() });
    // The tee wait's label, with "Who's first?" in the name's place.
    expect(screen.getByLabelText(ROUND_COPY.firstLabel)).toBeOnTheScreen();
    expect(screen.getByText(ROUND_COPY.first)).toBeOnTheScreen();
    expect(screen.getByText(ROUND_COPY.firstCue)).toBeOnTheScreen();
    expect(screen.getByText('Hole 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Round not started, hole 1 of 18')).toBeOnTheScreen();
    // Every ball waits under the screen.
    expect(dialCalls.filter((c) => c.kind === 'place')).toHaveLength(4);

    await wait(420);
    await fireEvent.press(screen.getByRole('button', { name: INSTRUCTION_COPY.button }));
    await wait(600);
    expect(screen.queryByRole('button', { name: INSTRUCTION_COPY.button })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: HELP_BUTTON_LABEL }));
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
    expect(screen.getByText(ROUND_COPY.first)).toBeOnTheScreen();
    await wait(279);
    expect(dialCalls).toEqual([]);
    await wait(1);
    // Put at next up, then 40 ms later it rolls onto the tee (and the next ball round to next up).
    expect(dialCalls.filter((c) => c.kind !== 'glyphs')).toEqual([{ kind: 'place', seat: 0 }]);
    await wait(40);
    expect(dialCalls.filter((c) => c.kind === 'roll').map((c) => c.seat)).toEqual([0, 1]);
    // "Who's first?" gives way to the first player's name alone; the spot tells VoiceOver to putt.
    await wait(1000);
    expect(screen.queryByText(ROUND_COPY.first)).toBeNull();
    const firstName = store.getState().game!.players.find((p) => p.ball === first)!.name;
    expect(screen.getAllByText(firstName).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText(`${firstName} to putt, 0 strokes on hole 1`)).toBeTruthy();

    // The label is hidden from VoiceOver (the spot says it); the sheet's title has the same words.
    const hidden = { includeHiddenElements: true };
    const sheetTitles = screen.queryAllByText(ROUND_COPY.teeCue, hidden).length;
    const teeCues = () => screen.queryAllByText(ROUND_COPY.teeCue, hidden).length - sheetTitles;

    // A putt tumbles the live ball.
    dialCalls.length = 0;
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    expect(dialCalls).toEqual([
      { kind: 'glyphs', seat: 0 },
      { kind: 'spin', seat: 0 },
    ]);
    // Holed: the ball rolls off and the spot stays empty; the next player is named, and asked to
    // put their ball down.
    dialCalls.length = 0;
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
    expect(dialCalls.filter((c) => c.kind === 'roll').map((c) => c.seat)).toEqual([0]);
    // Holed in 1 on a par 2: its row shows −1.
    expect(screen.getByText('−1')).toBeOnTheScreen();
    const second = store.getState().round!.balls[1].id;
    const name = store.getState().game!.players.find((p) => p.ball === second)!.name;
    await wait(1000);
    expect(screen.getAllByText(name).length).toBeGreaterThanOrEqual(1);
    expect(teeCues()).toBe(1);
    expect(screen.getByLabelText(`${name} is up: place the ball in the white circle`)).toBeTruthy();

    // On the tee: it rolls in from next up, the ball after it round to next up.
    dialCalls.length = 0;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: second }));
    expect(
      dialCalls
        .filter((c) => c.kind === 'roll')
        .map((c) => c.seat)
        .sort(),
    ).toEqual([1, 2]);
    await wait(1000);
    expect(teeCues()).toBe(0);
    expect(screen.getByLabelText(`${name} to putt, 0 strokes on hole 1`)).toBeTruthy();
  });

  it('taps as your ball lands in the spot after the tee, and not while Scores shows', async () => {
    const { simulator, store } = await setup({ ballCount: 3 });
    const [first, second, third] = store.getState().round!.balls.map((b) => b.id);
    await render(<Connected store={store} you={second} />, { wrapper: providersFor() });
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await wait(2000);
    expect(roundHaptics.landing).toHaveBeenCalledTimes(1);
    expect(roundHaptics.yourTurn).not.toHaveBeenCalled();

    // A stroke first, so the hole is not a hole in one.
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
    // Named, but the turn starts on the tee: nothing yet.
    await wait(3000);
    expect(roundHaptics.yourTurn).not.toHaveBeenCalled();
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: second }));
    // As the roll into the spot ends.
    await wait(700);
    expect(roundHaptics.yourTurn).not.toHaveBeenCalled();
    await wait(100);
    expect(roundHaptics.yourTurn).toHaveBeenCalledTimes(1);
    expect(roundHaptics.turn).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('tab', { name: 'Scores' }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: second }));
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: second }));
    await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: third }));
    await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: third }));
    await wait(1000);
    expect(store.getState().game!.currentHole).toBe(2);
    expect(roundHaptics.newHole).not.toHaveBeenCalled();
    expect(roundHaptics.yourTurn).toHaveBeenCalledTimes(1);
  });

  it('keeps a button top right: the ? (the instruction video) until the round is live, then Fix a score', async () => {
    const { simulator, store } = await setup({ ballCount: 2 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    expect(screen.queryByRole('button', { name: ROUND_COPY.fixScore })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: HELP_BUTTON_LABEL }));
    expect(screen.getByText(INSTRUCTION_COPY.line)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: INSTRUCTION_COPY.button }));

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    await wait(2000);
    expect(screen.getByRole('button', { name: ROUND_COPY.fixScore })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: HELP_BUTTON_LABEL })).toBeNull();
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
    expect(screen.queryByRole('button', { name: INSTRUCTION_COPY.button })).toBeNull();
    expect(screen.queryByText(ROUND_COPY.first)).toBeNull();
    const game = store.getState().game!;
    expect(screen.getByText(`Hole ${game.currentHole}`)).toBeOnTheScreen();
  });

  it.each([
    [false, 1],
    [true, 0],
  ])(
    'a hole in one with Your group over the screen (%s) skips the moment',
    async (covered, moments) => {
      const { simulator, store } = await setup({ ballCount: 3 });
      await render(<Connected store={store} covered={covered} />, { wrapper: providersFor() });
      const first = store.getState().round!.balls[0].id;
      await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
      await wait(2000);
      await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
      expect(store.getState().game!.holesInOne).toHaveLength(1);
      // The round's first: the coupon moment (skipped under Your group, never played later).
      expect(screen.queryAllByText(`Moment: coupon for ${first}`)).toHaveLength(moments);
    },
  );
});
