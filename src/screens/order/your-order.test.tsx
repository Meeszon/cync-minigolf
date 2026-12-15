import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { testOrderStore } from './test-order-store';
import { YourOrder } from './your-order';

const mockBar = testOrderStore();

jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  return {
    get orderStore() {
      return mockBar.store;
    },
    useOrder: (selector: (state: unknown) => unknown) => useStore(mockBar.store, selector),
  };
});
jest.mock('@/components/edge-fade', () => ({
  EdgeFade: ({ children }: { children: unknown }) => children,
}));

const handlers = () => ({
  onCards: jest.fn(),
  onTab: jest.fn(),
  onScan: jest.fn(),
  onPlaced: jest.fn(),
});

async function withOrder(card = true) {
  await mockBar.store.ready;
  await act(async () => {
    mockBar.store.getState().clear();
    if (card)
      await mockBar.store
        .getState()
        .addCard({ number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' });
    mockBar.store.getState().setRound({ hole: 3, coupon: false });
    mockBar.store.getState().add('cola');
    mockBar.store.getState().add('cola');
  });
}
// Endless motion never settles under Jest.
jest.mock('./spinner', () => ({ Spinner: () => null }));

describe('YourOrder', () => {
  it('opens a tab with the order, inert while it is placed', async () => {
    await withOrder();
    const on = handlers();
    await render(<YourOrder {...on} />, { wrapper: providersFor() });
    expect(screen.getByText('Opens a tab. Pay once, when you’re done.')).toBeOnTheScreen();
    // 2 × $3.50, 8% tax.
    const place = screen.getByRole('button', { name: 'Open tab · $7.56' });

    await fireEvent.press(place);
    expect(mockBar.store.getState().placing).toBe(true);
    expect(screen.getByLabelText('Placing your order')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    expect(mockBar.store.getState().cart).toEqual([{ item: 'cola', count: 2 }]);

    await act(async () => mockBar.placed({ ok: true, id: 'o1', at: Date.now() }));
    expect(on.onPlaced).toHaveBeenCalledTimes(1);
    expect(mockBar.store.getState().tab?.orders).toHaveLength(1);
  });

  it('asks for a card before the first order', async () => {
    await withOrder(false);
    const on = handlers();
    await render(<YourOrder {...on} />, { wrapper: providersFor() });
    expect(screen.getByText('Add a card')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('order-place'));
    expect(on.onCards).toHaveBeenCalledTimes(1);
    expect(mockBar.store.getState().placing).toBe(false);
  });

  it('says a card was declined, and that note opens the cards', async () => {
    await withOrder();
    const on = handlers();
    await render(<YourOrder {...on} />, { wrapper: providersFor() });
    await fireEvent.press(screen.getByTestId('order-place'));
    await act(async () => mockBar.placed({ ok: false, reason: 'declined' }));
    const note = screen.getByTestId('order-refused');
    expect(note.props.accessibilityLabel).toBe(
      'Card declined. Nothing was held. Try another card.',
    );
    await fireEvent.press(note);
    expect(on.onCards).toHaveBeenCalledTimes(1);
    expect(on.onPlaced).not.toHaveBeenCalled();
  });
});
