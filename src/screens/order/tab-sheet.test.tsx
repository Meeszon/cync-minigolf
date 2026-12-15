import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';
import { testOrderStore } from '@/testing/order-store';

import { TabSheet } from './tab-sheet';

const mockBar = testOrderStore();

jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  return {
    useOrder: (selector: (state: unknown) => unknown) => useStore(mockBar.store, selector),
  };
});

async function openTab() {
  await mockBar.store.ready;
  const state = mockBar.store.getState();
  await act(async () => {
    await state.addCard({
      number: '4242 4242 4242 4242',
      expires: '08/28',
      cvc: '123',
      zip: '10001',
    });
    state.setRound({ hole: 3, coupon: false });
    state.add('cola');
    state.add('lemonade');
    const placed = state.place();
    mockBar.placed({ ok: true, id: 'o1', at: new Date(2026, 11, 8, 19, 54).getTime() });
    await placed;
  });
}
// Endless motion never settles under Jest.
jest.mock('./spinner', () => ({ Spinner: () => null }));
jest.mock('./shimmer-text', () => {
  const { Text } = jest.requireActual('react-native');
  return { ShimmerText: ({ children }: { children: string }) => <Text>{children}</Text> };
});

describe('TabSheet', () => {
  it('closes the tab with a tip and keeps showing what was paid', async () => {
    await openTab();
    await render(<TabSheet open onClose={jest.fn()} onCards={jest.fn()} />, {
      wrapper: providersFor(),
    });
    expect(screen.getByText('7:54 PM')).toBeOnTheScreen();
    // $3.50 + $4.00, 8% tax.
    expect(screen.getByText('$8.10')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Close tab' }));
    expect(screen.getByRole('radio', { name: '18%, $1.35' }).props.accessibilityState).toEqual({
      checked: true,
    });
    await fireEvent.press(screen.getByRole('radio', { name: 'No tip, $0' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Pay $8.10' }));
    expect(screen.getByLabelText('Paying')).toBeOnTheScreen();

    await act(async () => mockBar.paid({ ok: true }));
    expect(mockBar.store.getState()).toMatchObject({ tab: null, cards: [] });
    expect(screen.getByText('Tab closed')).toBeOnTheScreen();
    expect(screen.getByText('1 order this round')).toBeOnTheScreen();
    expect(screen.getByText('Visa •••• 4242 · receipt sent to your email')).toBeOnTheScreen();
  });
});
