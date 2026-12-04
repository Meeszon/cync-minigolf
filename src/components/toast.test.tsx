import { act, render, renderHook, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { motion } from '@/theme/tokens';

import { Toast, useToast } from './toast';

describe('useToast', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows a note for 2.6 s, and a new note starts the time again', async () => {
    const { result } = await renderHook(() => useToast());
    await act(() => result.current.show('One'));
    expect(result.current.message).toBe('One');
    await act(() => jest.advanceTimersByTime(motion.toast.hold - 100));
    await act(() => result.current.show('Two'));
    await act(() => jest.advanceTimersByTime(motion.toast.hold - 100));
    expect(result.current.message).toBe('Two');
    await act(() => jest.advanceTimersByTime(100));
    expect(result.current.message).toBeNull();
  });

  it('hides at once on hide()', async () => {
    const { result } = await renderHook(() => useToast());
    await act(() => result.current.show('One'));
    await act(() => result.current.hide());
    expect(result.current.message).toBeNull();
  });
});

describe('Toast', () => {
  it('shows the message, and nothing without one', async () => {
    const wrapper = providersFor();
    const { rerender } = await render(<Toast message="Hello" bottom={100} />, { wrapper });
    expect(screen.getByText('Hello')).toBeOnTheScreen();
    await rerender(<Toast message={null} bottom={100} />);
    expect(screen.queryByText('Hello')).toBeNull();
  });
});
