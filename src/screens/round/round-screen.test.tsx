import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { t } from '@/copy';
import { providersFor } from '@/testing/providers';
import { motion } from '@/theme/motion';

import { Connected, live, sense, setup, step, turn, wait } from './round-screen-harness';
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
// The hole picker's rail and the Scores grid are tested in their own files; here they only cost time.
jest.mock('./fix/hole-rail', () => ({ HoleRail: () => null }));
jest.mock('@/components/scores/score-grid', () => ({ ScoreGrid: () => null }));
jest.mock(
  '@/components/motion/haptics',
  () => jest.requireActual('./round-screen-mocks').roundMocks.haptics,
);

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
    expect(screen.getByLabelText(copy.round.firstLabel)).toBeOnTheScreen();
    expect(screen.getByText(copy.round.first)).toBeOnTheScreen();
    expect(screen.getByText(copy.round.firstCue)).toBeOnTheScreen();
    expect(screen.getByText('Hole 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Round not started, hole 1 of 18')).toBeOnTheScreen();
    // Every ball waits under the screen.
    expect(dialCalls.filter((c) => c.kind === 'place')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: copy.round.fixScore })).toBeNull();

    await wait(420);
    await fireEvent.press(screen.getByRole('button', { name: copy.common.gotIt }));
    await wait(600);
    expect(screen.queryByRole('button', { name: copy.common.gotIt })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: copy.common.help }));
    expect(screen.getByRole('button', { name: copy.common.gotIt })).toBeOnTheScreen();
  });

  it('starts the round: the sheet goes down, then the first ball lands on the tee', async () => {
    const { simulator, store } = await setup({ ballCount: 3 });
    await render(<Connected store={store} />, { wrapper: providersFor() });
    await wait(500);
    expect(screen.getByRole('button', { name: copy.common.gotIt })).toBeOnTheScreen();
    dialCalls.length = 0;

    const first = store.getState().round!.balls[0].id;
    await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
    // The sheet goes down at once; the ball waits 280 ms for it.
    expect(screen.queryByRole('button', { name: copy.common.gotIt })).toBeNull();
    // Until the sheet is down nothing else changes (the walkthrough's tee → teeGo).
    expect(screen.getByText(copy.round.first)).toBeOnTheScreen();
    await wait(279);
    expect(dialCalls).toEqual([]);
    await wait(1);
    // Put at next up, then 40 ms later it rolls onto the tee (and the next ball round to next up).
    expect(dialCalls.filter((c) => c.kind !== 'glyphs')).toEqual([{ kind: 'place', seat: 0 }]);
    await wait(40);
    expect(dialCalls.filter((c) => c.kind === 'roll').map((c) => c.seat)).toEqual([0, 1]);
    // "Who's first?" gives way to the first player's name alone; the spot tells VoiceOver to putt.
    await wait(1000);
    expect(screen.queryByText(copy.round.first)).toBeNull();
    const firstName = store.getState().game!.players.find((p) => p.ball === first)!.name;
    expect(screen.getAllByText(firstName).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText(`${firstName} to putt, 0 strokes on hole 1`)).toBeTruthy();
  });

  it('plays a turn: a putt tumbles the ball, holed it rolls off and the next ball rolls in', async () => {
    const { simulator, store, first } = await live({ strokes: 0 });

    // The label is hidden from VoiceOver (the spot says it); the sheet's title has the same words.
    const hidden = { includeHiddenElements: true };
    const sheetTitles = screen.queryAllByText(copy.round.teeCue, hidden).length;
    const teeCues = () => screen.queryAllByText(copy.round.teeCue, hidden).length - sheetTitles;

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
    const second = store.getState().round!.balls[1].id;
    const name = store.getState().game!.players.find((p) => p.ball === second)!.name;
    await wait(1000);
    expect(dialCalls.filter((c) => c.kind === 'roll').map((c) => c.seat)).toEqual([0]);
    expect(screen.getAllByText(name).length).toBeGreaterThanOrEqual(1);
    expect(teeCues()).toBe(1);
    // Top right, the ? (the instruction video) gives way to Fix a score.
    expect(screen.getByRole('button', { name: copy.round.fixScore })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: copy.common.help })).toBeNull();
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
    expect(screen.queryByRole('button', { name: copy.common.gotIt })).toBeNull();
    expect(screen.queryByText(copy.round.first)).toBeNull();
    const game = store.getState().game!;
    expect(screen.getByText(`Hole ${game.currentHole}`)).toBeOnTheScreen();
  });

  it.each([
    [false, 1],
    [true, 0],
  ])(
    'a hole in one with Your group over the screen (%s) skips the moment',
    async (covered, moments) => {
      const { simulator, store, first } = await live({ strokes: 0, covered });
      await sense(simulator, { type: 'ballHoled', hole: 1, ball: first });
      expect(store.getState().game!.holesInOne).toHaveLength(1);
      // The round's first: the coupon moment (skipped under Your group, never played later).
      expect(screen.queryAllByText(`Moment: coupon for ${first}`)).toHaveLength(moments);
    },
  );
});

describe('RoundScreen over a round', () => {
  let ctx: Awaited<ReturnType<typeof setup>> & {
    first: string;
    errors: jest.SpyInstance;
  };
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const round = await setup({ ballCount: 2 });
    await render(<Connected store={round.store} />, { wrapper: providersFor() });
    const first = round.store.getState().round!.balls[0].id;
    await sense(round.simulator, { type: 'ballAtTee', hole: 1, ball: first });
    await wait(1500);
    ctx = { ...round, first, errors };
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('plays two holes, following the hole, and hands over to Results once the round ends', async () => {
    const { simulator, store, first, errors } = ctx;
    const second = store.getState().round!.balls[1].id;
    const name = store.getState().game!.players.find((p) => p.ball === first)!.name;
    expect(screen.getByText('Hole 1')).toBeOnTheScreen();
    expect(screen.getByLabelText(`${name} to putt, 0 strokes on hole 1`)).toBeTruthy();

    // The header follows the hole; the first ball is asked onto the next tee.
    await sense(simulator, ...turn(1, first, 2).slice(1), ...turn(1, second, 3));
    await wait(1500);
    expect(screen.getByText('Hole 2')).toBeOnTheScreen();
    expect(screen.getByLabelText(`${name} is up: place the ball in the white circle`)).toBeTruthy();
    await sense(simulator, ...turn(2, first, 2), ...turn(2, second, 2));
    await wait(1500);
    expect(screen.getByText('Hole 3')).toBeOnTheScreen();

    await act(async () => simulator.playToEnd());
    expect(store.getState().game!.status).toBe('ended');
    await wait(motion.roundEnd - 1);
    expect(router.replace).not.toHaveBeenCalled();
    await wait(1);
    expect(router.replace).toHaveBeenCalledWith('/results');
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
