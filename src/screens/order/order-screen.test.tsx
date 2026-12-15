import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { providersFor } from '@/testing/providers';

import { OrderScreen } from './order-screen';

// The real store logic, on a bar that takes every order and storage kept in memory.
jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  const { createOrderStore } = jest.requireActual('@/order/order-store');
  const { memoryStorage } = jest.requireActual('@/round/storage');
  const { backend } = jest.requireActual('@/backend');
  const orderStore = createOrderStore({
    service: {
      ...backend.orderService({ redeemCoupon: async () => ({ ok: true }) }),
      place: async () => ({ ok: true, id: 'o1', at: 0 }),
      closeTab: () => new Promise(() => undefined),
      onDelivered: () => () => undefined,
    },
    storage: memoryStorage(),
    taxPercent: () => 8,
  });
  return {
    orderStore,
    useOrder: (selector: (state: unknown) => unknown) => useStore(orderStore, selector),
  };
});
jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('@react-native-masked-view/masked-view', () => {
  const { View } = jest.requireActual('react-native');
  return function MaskedView({ children }: { children: ReactNode }) {
    return <View>{children}</View>;
  };
});
jest.mock('./table-scanner', () => ({ TableScanner: () => null }));
jest.mock('./order-sheets', () => ({ OrderSheets: () => null }));

const { orderStore } = jest.requireMock('@/order/app-order');
const VISA = { number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' };

const hidden = (testID: string) =>
  screen.getByTestId(testID, { includeHiddenElements: true }).props.accessibilityElementsHidden;

async function open() {
  await orderStore.ready;
  await orderStore.getState().addCard(VISA);
  orderStore.getState().setRound({ hole: 3, coupon: false });
  await render(<OrderScreen centre={{ kind: 'join' }} onBack={jest.fn()} couponPrint={null} />, {
    wrapper: providersFor(),
  });
}

describe('OrderScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(async () => orderStore.getState().clear());
    jest.useRealTimers();
  });

  it('adds to the order, shows it, and glides back once it is emptied', async () => {
    await open();
    expect(screen.getByText('Drinks & snacks')).toBeTruthy();
    expect(screen.getByText('Brought straight to whichever hole you’re on.')).toBeTruthy();
    expect(hidden('your-order-layer')).toBe(true);

    await fireEvent.press(screen.getByLabelText('Add Coca-Cola'));
    expect(orderStore.getState().cart).toEqual([{ item: 'cola', count: 1 }]);
    const pill = screen.getByLabelText('View order, 1 item, $3.50');

    await fireEvent.press(pill);
    expect(hidden('your-order-layer')).toBe(false);
    expect(screen.getByLabelText('Back to the menu')).toBeTruthy();

    await act(async () => orderStore.getState().remove('cola'));
    expect(hidden('your-order-layer')).toBe(true);
    expect(screen.queryByLabelText('Back to the menu')).toBeNull();
  });

  it('swaps the list to another category', async () => {
    await open();
    await act(async () => jest.advanceTimersByTime(600));
    expect(hidden('items-drinks')).toBe(false);
    await fireEvent.press(screen.getByTestId('category-snacks'));
    expect(orderStore.getState().category).toBe('snacks');
    expect(hidden('items-snacks')).toBe(false);
    expect(hidden('items-drinks')).toBe(true);
  });

  it('goes back to the menu once the order is placed, where the status arrives', async () => {
    await open();
    await fireEvent.press(screen.getByLabelText('Add Coca-Cola'));
    await fireEvent.press(screen.getByTestId('view-order'));
    await fireEvent.press(screen.getByTestId('order-place'));
    await act(async () => jest.advanceTimersByTime(2000));
    expect(hidden('your-order-layer')).toBe(true);
    expect(screen.getByText('Order’s in.')).toBeTruthy();
    expect(screen.getByLabelText('Receipt, 1 item, $3.78')).toBeTruthy();
  });
});
