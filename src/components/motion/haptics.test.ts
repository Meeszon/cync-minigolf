import * as Haptics from 'expo-haptics';
import { AppState } from 'react-native';

import {
  HAPTIC_GAP_MS,
  RAIL_TICK_GAP_MS,
  haptics,
  railTick,
  resetHapticGate,
  roundHaptics,
} from './haptics';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Soft: 'soft', Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

const selection = jest.mocked(Haptics.selectionAsync);
const impact = jest.mocked(Haptics.impactAsync);
const notification = jest.mocked(Haptics.notificationAsync);

function setAppState(state: string) {
  Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  resetHapticGate();
  setAppState('active');
});

afterEach(() => jest.useRealTimers());

it('maps each name onto its iOS feedback', () => {
  const each = [
    [haptics.tick, () => expect(selection).toHaveBeenCalled()],
    [haptics.soft, () => expect(impact).toHaveBeenCalledWith('soft')],
    [haptics.tap, () => expect(impact).toHaveBeenCalledWith('light')],
    [haptics.thud, () => expect(impact).toHaveBeenCalledWith('medium')],
    [haptics.success, () => expect(notification).toHaveBeenCalledWith('success')],
    [haptics.error, () => expect(notification).toHaveBeenCalledWith('error')],
  ] as const;
  for (const [fire, check] of each) {
    fire();
    check();
    jest.advanceTimersByTime(HAPTIC_GAP_MS);
  }
});

it('drops a second haptic inside the gap and plays one after it', () => {
  haptics.tick();
  jest.advanceTimersByTime(HAPTIC_GAP_MS - 1);
  haptics.tap();
  expect(impact).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  haptics.tap();
  expect(impact).toHaveBeenCalledTimes(1);
});

it('a dropped haptic does not hold the gate open', () => {
  haptics.tick();
  jest.advanceTimersByTime(100);
  haptics.tick();
  jest.advanceTimersByTime(HAPTIC_GAP_MS - 100);
  haptics.tick();
  expect(selection).toHaveBeenCalledTimes(2);
});

it('success and error win over a quieter one inside the gap', () => {
  haptics.thud();
  haptics.error();
  expect(notification).toHaveBeenCalledWith('error');
  jest.advanceTimersByTime(HAPTIC_GAP_MS);
  haptics.tap();
  haptics.success();
  expect(notification).toHaveBeenCalledWith('success');
});

it('success and error do not play over each other inside the gap', () => {
  haptics.success();
  haptics.error();
  haptics.tick();
  expect(notification).toHaveBeenCalledTimes(1);
  expect(selection).not.toHaveBeenCalled();
});

it('is silent while the app is not in front', () => {
  setAppState('background');
  haptics.success();
  setAppState('inactive');
  haptics.tap();
  expect(notification).not.toHaveBeenCalled();
  expect(impact).not.toHaveBeenCalled();
});

it('keeps the round names on the vocabulary', () => {
  roundHaptics.yourTurn();
  expect(impact).toHaveBeenCalledWith('medium');
  jest.advanceTimersByTime(HAPTIC_GAP_MS);
  roundHaptics.newHole();
  expect(selection).toHaveBeenCalledTimes(1);
});

it("lets the rail's ticks come 40 ms apart, dropping the ones in between", () => {
  railTick();
  jest.advanceTimersByTime(RAIL_TICK_GAP_MS - 1);
  railTick();
  expect(selection).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(1);
  railTick();
  expect(selection).toHaveBeenCalledTimes(2);
  haptics.tap();
  expect(impact).not.toHaveBeenCalled();
});
