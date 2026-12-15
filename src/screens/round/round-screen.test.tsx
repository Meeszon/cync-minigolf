import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useStore } from 'zustand';

import { haptics, roundHaptics } from '@/components/motion/haptics';
import { HELP_BUTTON_LABEL } from '@/components/sheet/help-sheet';
import { setScoresShown } from '@/navigation/round-page';
import { createRoundStore, type RoundStore } from '@/round/round-store';
import { createSimulator } from '@/round/simulator';
import { memoryStorage } from '@/round/storage';
import { createManualScheduler } from '@/round/testing/manual-scheduler';
import { providersFor } from '@/testing/providers';

import { FIX_COPY } from './fix-copy';
import { INSTRUCTION_COPY } from './instruction-sheet';
import { ROUND_COPY } from './round-copy';
import { RoundScreen } from './round-screen';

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
// The Hole in one layer draws with Skia too: a stand-in that shows which moment it was given, and
// plays it through at once (started, the turn passes, over) so the round goes on. With
// `mockCoupon.waits`, a coupon lands and waits for Keep playing instead.
const mockCoupon = { waits: false, keptPlaying: 0 };
jest.mock('./hole-in-one/hole-in-one-layer', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  function FakeLayer({
    handle,
    moment,
    onStep,
  }: {
    handle?: React.Ref<{ keepPlaying: () => boolean }>;
    moment: { id: number; kind: string; content: { ball: string } } | null;
    onStep: (id: number, step: string) => void;
  }) {
    const id = moment?.id;
    const waits = mockCoupon.waits && moment?.kind === 'coupon';
    React.useImperativeHandle(handle, () => ({
      keepPlaying: () => {
        if (id === undefined || !waits) return false;
        mockCoupon.keptPlaying += 1;
        onStep(id, 'back');
        onStep(id, 'passed');
        onStep(id, 'ended');
        return true;
      },
    }));
    React.useEffect(() => {
      if (id === undefined) return;
      onStep(id, 'started');
      if (waits) {
        onStep(id, 'coupon');
        onStep(id, 'wait');
        return;
      }
      const timer = setTimeout(() => {
        onStep(id, 'passed');
        onStep(id, 'ended');
      }, 100);
      return () => clearTimeout(timer);
    }, [id, onStep, waits]);
    return moment ? <Text>{`Moment: ${moment.kind} for ${moment.content.ball}`}</Text> : null;
  }
  return { HoleInOneLayer: FakeLayer };
});
jest.mock('@/components/motion/haptics', () => ({
  haptics: {
    tick: jest.fn(),
    soft: jest.fn(),
    tap: jest.fn(),
    thud: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
  },
  roundHaptics: {
    landing: jest.fn(),
    yourTurn: jest.fn(),
    turn: jest.fn(),
    newHole: jest.fn(),
    ballIn: jest.fn(),
    celebrate: jest.fn(),
    stored: jest.fn(),
  },
}));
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
  const { service, controls: simulator } = createSimulator({
    scheduler,
    strokeCap: rules.strokeCap,
  });
  const round = simulator.startRound({ seed, ballCount });
  const store = createRoundStore({ service, storage: memoryStorage(), rules });
  await store.getState().join(round.joinCode);
  await store.getState().claimBall(round.balls[0].id);
  return { scheduler, simulator, store };
}

function Connected({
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

  describe('Scores', () => {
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

  describe('The hole picker', () => {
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
    const check = () => screen.queryByRole('button', { name: FIX_COPY.done });

    it('opens from the pen; the check takes its place and sends the fix on close', async () => {
      const { store, first } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await wait(400);
      expect(check()).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: ROUND_COPY.fixScore })).toBeNull();
      expect(screen.getByRole('button', { name: ROUND_COPY.holeTitle(1, true) })).toBeOnTheScreen();

      await decrement(/^Blue, hole 1/);
      // Nothing is sent until the picker closes.
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 2, fixed: false });
      expect(haptics.tap).not.toHaveBeenCalled();

      await fireEvent.press(check()!);
      await wait(400);
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
      expect(haptics.tap).toHaveBeenCalledTimes(1);
      expect(check()).toBeNull();
      expect(screen.getByRole('button', { name: ROUND_COPY.fixScore })).toBeOnTheScreen();
    });

    it('the title opens and closes it, sending on close', async () => {
      const { store, first } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.holeTitle(1, false) }));
      await wait(400);
      expect(check()).toBeOnTheScreen();
      await decrement(/^Blue, hole 1/);
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.holeTitle(1, true) }));
      await wait(400);
      expect(check()).toBeNull();
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
    });

    it('the ring closes it and sends; so does the Scores tab, which then shows Scores', async () => {
      const { store, first } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await decrement(/^Blue, hole 1/);
      await fireEvent.press(screen.getByRole('tab', { name: ROUND_COPY.backToHole(1) }));
      await wait(400);
      expect(check()).toBeNull();
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
      expect(screen.getByLabelText('Players on hole 1')).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await decrement(/^Blue, hole 1/);
      await fireEvent.press(screen.getByRole('tab', { name: 'Scores' }));
      await wait(400);
      expect(check()).toBeNull();
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 0, fixed: true });
      expect(screen.getByLabelText('Scorecard, hole 1 of 18')).toBeOnTheScreen();
    });

    it('the X closes it and sends nothing; Group is back in its place', async () => {
      const { store, first } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await wait(400);
      expect(screen.queryByRole('button', { name: ROUND_COPY.group })).toBeNull();
      await decrement(/^Blue, hole 1/);
      await fireEvent.press(screen.getByRole('button', { name: FIX_COPY.cancel }));
      await wait(400);
      expect(check()).toBeNull();
      expect(screen.queryByRole('button', { name: FIX_COPY.cancel })).toBeNull();
      expect(screen.getByRole('button', { name: ROUND_COPY.group })).toBeOnTheScreen();
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 2, fixed: false });
      expect(haptics.tap).not.toHaveBeenCalled();

      // The next open starts from the game, not the dropped draft.
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      expect(screen.getByLabelText('Blue, hole 1: 2 strokes')).toBeOnTheScreen();
    });

    it('Order works while open: it sends the fix, closes it and opens Order', async () => {
      const onOrder = jest.fn();
      const { store, first } = await live({ onOrder });
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await decrement(/^Blue, hole 1/);
      await fireEvent.press(screen.getByTestId('nav-order'));
      await wait(400);
      expect(onOrder).toHaveBeenCalledTimes(1);
      expect(check()).toBeNull();
      expect(strokesOf(store, first, 1)).toMatchObject({ strokes: 1, fixed: true });
    });

    it('captions the hole being played: the steppers on hole 1, then Swipe back', async () => {
      const { simulator, store } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await wait(400);
      expect(screen.getByText(FIX_COPY.useSteppers)).toBeOnTheScreen();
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
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await wait(400);
      expect(screen.getByText(`Swipe ${FIX_COPY.swipeBack[1]}`)).toBeOnTheScreen();
    });

    it('follows the game while open: a new stroke shows on a stepper nobody touched', async () => {
      const { simulator, first } = await live();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await act(async () => simulator.sense({ type: 'stroke', hole: 1, ball: first }));
      expect(screen.getByLabelText('Blue, hole 1: 3 strokes')).toBeOnTheScreen();
    });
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

  it('takes the pen over the coupon as Keep playing: the hole picker does not open', async () => {
    mockCoupon.waits = true;
    mockCoupon.keptPlaying = 0;
    try {
      const { simulator, store } = await setup({ ballCount: 3 });
      await render(<Connected store={store} />, { wrapper: providersFor() });
      const first = store.getState().round!.balls[0].id;
      await act(async () => simulator.sense({ type: 'ballAtTee', hole: 1, ball: first }));
      await wait(2000);
      await act(async () => simulator.sense({ type: 'ballHoled', hole: 1, ball: first }));
      expect(screen.getByText(`Moment: coupon for ${first}`)).toBeOnTheScreen();
      await fireEvent.press(screen.getByRole('button', { name: ROUND_COPY.fixScore }));
      await wait(400);
      expect(mockCoupon.keptPlaying).toBe(1);
      expect(screen.queryByRole('button', { name: FIX_COPY.done })).toBeNull();
    } finally {
      mockCoupon.waits = false;
    }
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
