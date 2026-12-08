import { act, renderHook } from '@testing-library/react-native';

import { useTimeline } from './timeline';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('runs a step after its time', async () => {
  const step = jest.fn();
  const { result } = await renderHook(() => useTimeline(false));
  result.current.later(100, step);
  await act(() => jest.advanceTimersByTime(100));
  expect(step).toHaveBeenCalledTimes(1);
});

it('drops steps on unmount, and any asked for after it', async () => {
  const step = jest.fn();
  const { result, unmount } = await renderHook(() => useTimeline(false));
  const { later } = result.current;
  later(100, step);
  await unmount();
  later(100, step);
  jest.advanceTimersByTime(1000);
  expect(step).not.toHaveBeenCalled();
});
