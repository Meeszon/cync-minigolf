import { act, renderHook } from '@testing-library/react-native';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { useRoomWithoutMinus } from './use-room-without-minus';

const FADE = 180;

it('gives the minus its room from the first one on, and takes it back once it has faded', async () => {
  jest.useFakeTimers();
  const order = createStore(() => ({ count: 0 }));
  const { result } = await renderHook(() =>
    useRoomWithoutMinus(
      useStore(order, (s) => s.count),
      FADE,
    ),
  );
  await act(async () => jest.advanceTimersByTime(FADE));
  expect(result.current).toBe(true);
  await act(async () => order.setState({ count: 1 }));
  expect(result.current).toBe(false);
  await act(async () => order.setState({ count: 0 }));
  expect(result.current).toBe(false);
  await act(async () => jest.advanceTimersByTime(FADE));
  expect(result.current).toBe(true);
  jest.useRealTimers();
});
