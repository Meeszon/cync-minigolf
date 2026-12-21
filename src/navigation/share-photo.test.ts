import { act, renderHook } from '@testing-library/react-native';

import { roundStore } from '@/round/app-round';

import { keepSharePhoto, useSharePhoto } from './share-photo';

jest.mock('@/round/app-round', () => {
  const { createStore } = jest.requireActual<typeof import('zustand/vanilla')>('zustand/vanilla');
  return { roundStore: createStore(() => ({ round: { id: 'round-1' }, connection: 'connected' })) };
});

describe('the Share photo', () => {
  it('stays for the round and is dropped when the round is left', async () => {
    const { result } = await renderHook(() => useSharePhoto());
    await act(async () => keepSharePhoto('file:///team.jpg'));
    await act(async () => roundStore.setState({ connection: 'reconnecting' }));
    expect(result.current).toBe('file:///team.jpg');
    await act(async () => roundStore.setState({ round: null }));
    expect(result.current).toBeNull();
  });
});
