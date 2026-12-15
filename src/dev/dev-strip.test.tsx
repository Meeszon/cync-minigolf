import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DevStrip } from './dev-strip';
import { useStripStore } from './strip-store';

const metrics = {
  frame: { x: 0, y: 0, width: 375, height: 812 },
  insets: { top: 50, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

let mockPath = '/round';
jest.mock('expo-router', () => ({
  usePathname: () => mockPath,
  router: { push: jest.fn(), dismissTo: jest.fn(), back: jest.fn() },
}));

jest.mock('@/components/screen/screen-header', () => ({ useHeaderBottom: () => 100 }));

// The app's simulator and round store, on a manual clock and in memory.
jest.mock('@/round/app-round', () => {
  const { createRoundStore } = jest.requireActual('@/round/round-store');
  const { createSimulator } = jest.requireActual('@/round/simulator');
  const { memoryStorage } = jest.requireActual('@/round/storage');
  const { createManualScheduler } = jest.requireActual('@/round/testing/manual-scheduler');
  const { useStore } = jest.requireActual('zustand');
  const scheduler = createManualScheduler();
  const { service, controls } = createSimulator({ scheduler });
  const roundStore = createRoundStore({
    service,
    storage: memoryStorage(),
    rules: { strokeCap: 9 },
  });
  return {
    scheduler,
    simulatorControls: controls,
    roundStore,
    useRound: (selector: (state: unknown) => unknown) => useStore(roundStore, selector),
  };
});

jest.mock('./fake-controls', () => ({
  simulatorControls: jest.requireMock('@/round/app-round').simulatorControls,
}));

const app = jest.requireMock('@/round/app-round');

async function joinedRound() {
  const round = app.simulatorControls.startRound({ seed: 3, ballCount: 3 });
  await act(() => app.roundStore.getState().join(round.joinCode));
  return round;
}

describe('DevStrip', () => {
  beforeEach(() => {
    mockPath = '/round';
  });

  it('drives autoplay from the round screen, and the round moves on', async () => {
    await joinedRound();
    // Played ahead by hand first: autoplay must carry on from there.
    await act(async () => {
      app.simulatorControls.playToNextHole();
    });
    await render(<DevStrip />, { wrapper });
    const before = app.roundStore.getState().events.length;

    await fireEvent.press(screen.getByLabelText('Autoplay: 20×'));
    expect(app.simulatorControls.getStatus().playing).toBe(true);
    expect(app.simulatorControls.getStatus().speed).toBe(20);
    expect(screen.getByText(/▶20×/)).toBeTruthy();

    // Two minutes of the round (6 s at 20×): the hole now being played moves on.
    const live = app.roundStore.getState().game.activeBall;
    const strokesOnHole2 = () =>
      app.roundStore.getState().game.scores.find((sc: { ball: string }) => sc.ball === live)
        .holes[1].strokes;
    expect(strokesOnHole2()).toBe(0);
    await act(async () => app.scheduler.advance(6_000));
    expect(app.roundStore.getState().events.length).toBeGreaterThan(before);
    expect(strokesOnHole2()).toBeGreaterThan(0);

    await fireEvent.press(screen.getByLabelText('Autoplay: ❚❚'));
    expect(app.simulatorControls.getStatus().playing).toBe(false);
  });

  it('shows the round’s actions on the round, with only the coupon hole in one', async () => {
    await joinedRound();
    await render(<DevStrip />, { wrapper });
    expect(screen.getByLabelText('Coupon hole in one')).toBeTruthy();
    expect(screen.queryByLabelText('Hole in one')).toBeNull();
    expect(screen.queryByLabelText('Next hole')).toBeNull();
    expect(screen.queryByLabelText('Redeem the coupon on another phone')).toBeNull();
    expect(screen.queryByLabelText('Two holes in one')).toBeNull();
    expect(screen.getByLabelText('Open the dev panel')).toBeTruthy();
  });

  it('plays turns by hand: Tee for the ball the app waits for, Other for another ball', async () => {
    const round = await joinedRound();
    const [a, b, c] = round.balls.map((ball: { id: string }) => ball.id);
    const turn = () => {
      const { activeBall, activeOnTee } = app.roundStore.getState().game;
      return { activeBall, activeOnTee };
    };
    await render(<DevStrip />, { wrapper });

    await fireEvent.press(screen.getByLabelText('Up ball on the tee'));
    expect(turn()).toEqual({ activeBall: a, activeOnTee: true });
    await fireEvent.press(screen.getByText('Holed'));
    expect(turn()).toEqual({ activeBall: b, activeOnTee: false });
    expect(screen.getByText(/to tee/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Another ball on the tee'));
    expect(turn()).toEqual({ activeBall: c, activeOnTee: true });
  });

  it('shows each screen’s own actions, and stays away from the dev panel', async () => {
    mockPath = '/';
    const view = await render(<DevStrip />, { wrapper });
    expect(screen.getByLabelText('Join a new simulated round')).toBeTruthy();
    mockPath = '/pick-ball';
    await view.rerender(<DevStrip />);
    expect(screen.getByLabelText('Take a ball, name it and go on to the round')).toBeTruthy();
    mockPath = '/dev/panel';
    await view.rerender(<DevStrip />);
    expect(screen.queryByLabelText('Open the dev panel')).toBeNull();
  });

  it('opens a round on Join without joining it, and shows its code', async () => {
    mockPath = '/';
    await act(() => app.roundStore.getState().leave());
    await render(<DevStrip />, { wrapper });
    expect(screen.queryByText(/Rejoin/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('Open a new simulated round without joining it'));
    const code = app.simulatorControls.getStatus().joinCode;
    expect(code).toMatch(/^\d{4}$/);
    expect(screen.getByText(`Code ${code}`)).toBeTruthy();
    expect(app.roundStore.getState().joinStatus).not.toBe('joined');

    await act(() => app.roundStore.getState().join(code));
    expect(app.roundStore.getState().joinStatus).toBe('joined');
  });

  it('starts a 9-hole round on Join once 9 is picked next to the balls, and keeps the pick', async () => {
    mockPath = '/';
    const AsyncStorage = jest.requireMock('@react-native-async-storage/async-storage');
    await act(() => app.roundStore.getState().leave());
    await render(<DevStrip />, { wrapper });
    expect(screen.getByLabelText('Holes: 18').props.accessibilityState.checked).toBe(true);

    await fireEvent.press(screen.getByLabelText('Balls: 2'));
    await fireEvent.press(screen.getByLabelText('Holes: 9'));
    expect(useStripStore.getState()).toMatchObject({ ballCount: 2, holes: 9 });
    expect(JSON.parse(AsyncStorage.setItem.mock.calls.at(-1)[1])).toMatchObject({
      ballCount: 2,
      holes: 9,
    });

    await fireEvent.press(screen.getByLabelText('Open a new simulated round without joining it'));
    expect(app.simulatorControls.getStatus()).toMatchObject({ ballCount: 2, holes: 9 });
    await act(() => app.roundStore.getState().join(app.simulatorControls.getStatus().joinCode));
    expect(app.roundStore.getState().round.course.holes).toHaveLength(9);

    await act(async () => useStripStore.getState().setHoles(18));
    await act(async () => useStripStore.getState().setBallCount(4));
  });
});
