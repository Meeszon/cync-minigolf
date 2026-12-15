import { act, renderHook } from '@testing-library/react-native';

import { announce } from '@/components/announce';
import type { GameState } from '@/domain';

import { connectionNote } from './round-layout';
import { useCatchingUp, useReconnectingNote } from './use-connection-note';

jest.mock('@/components/announce', () => ({ announce: jest.fn() }));

const game = (n: number) => ({ currentHole: n }) as unknown as GameState;

describe('useCatchingUp', () => {
  it('holds from the drop through the game it catches up to, and lets go on the next', async () => {
    const before = game(1);
    const { result, rerender } = await renderHook(
      ({ reconnecting, g }: { reconnecting: boolean; g: GameState }) =>
        useCatchingUp(reconnecting, g),
      { initialProps: { reconnecting: false, g: before } },
    );
    expect(result.current).toBe(false);
    await rerender({ reconnecting: true, g: before });
    expect(result.current).toBe(true);
    const caughtUp = game(3);
    await rerender({ reconnecting: false, g: caughtUp });
    expect(result.current).toBe(true);
    await rerender({ reconnecting: false, g: game(4) });
    expect(result.current).toBe(false);
  });
});

describe('useReconnectingNote', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(announce).mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('shows nothing for a blip', async () => {
    const { result, rerender } = await renderHook(
      ({ on }: { on: boolean }) => useReconnectingNote(on),
      {
        initialProps: { on: true },
      },
    );
    await act(() => jest.advanceTimersByTime(connectionNote.graceMs - 100));
    await rerender({ on: false });
    await act(() => jest.advanceTimersByTime(connectionNote.graceMs));
    expect(result.current).toBe(false);
    expect(announce).not.toHaveBeenCalled();
  });

  it('shows after a moment, goes when back, and says each once', async () => {
    const { result, rerender } = await renderHook(
      ({ on }: { on: boolean }) => useReconnectingNote(on),
      {
        initialProps: { on: true },
      },
    );
    await act(() => jest.advanceTimersByTime(connectionNote.graceMs));
    expect(result.current).toBe(true);
    await rerender({ on: true });
    await rerender({ on: false });
    expect(result.current).toBe(false);
    expect(jest.mocked(announce).mock.calls).toEqual([['Reconnecting'], ['Back online']]);
  });
});
