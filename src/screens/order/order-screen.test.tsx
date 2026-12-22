import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { testOrderStore } from '@/testing/order-store';
import { providersFor } from '@/testing/providers';

import { OrderScreen } from './order-screen';

// Built inside the mock: the screen's modules read the store as they load.
jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  const bar = jest.requireActual('@/testing/order-store').testOrderStore();
  return {
    bar,
    orderStore: bar.store,
    useOrder: (selector: (state: unknown) => unknown) => useStore(bar.store, selector),
  };
});
jest.mock('@react-native-masked-view/masked-view', () => {
  const { View } = jest.requireActual('react-native');
  return function MaskedView({ children }: { children: ReactNode }) {
    return <View>{children}</View>;
  };
});
jest.mock('./table-scanner', () => ({ TableScanner: () => null }));
jest.mock('./order-sheets', () => ({ OrderSheets: () => null }));
// Endless motion never settles under Jest.
jest.mock('./spinner', () => ({ Spinner: () => null }));

const bar: ReturnType<typeof testOrderStore> = jest.requireMock('@/order/app-order').bar;
const VISA = { number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' };

async function open() {
  await bar.store.ready;
  await bar.store.getState().addCard(VISA);
  bar.store.getState().setRound({ hole: 3 });
  await render(<OrderScreen centre={{ kind: 'join' }} onBack={jest.fn()} couponPrint={null} />, {
    wrapper: providersFor(),
  });
}

const reviewing = () => screen.queryByLabelText('Back to the menu') !== null;

describe('OrderScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(async () => bar.store.getState().clear());
    jest.useRealTimers();
  });

  it('reviews the order, glides back once it is emptied or placed, and shows the status', async () => {
    await open();
    expect(screen.getByText('Drinks & snacks')).toBeOnTheScreen();
    expect(reviewing()).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await fireEvent.press(screen.getByRole('button', { name: 'View order, 1 item, $3.50' }));
    expect(reviewing()).toBe(true);
    await act(async () => bar.store.getState().remove('cola'));
    expect(reviewing()).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await fireEvent.press(screen.getByRole('button', { name: 'View order, 1 item, $3.50' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Open tab · $3.78' }));
    await act(async () => bar.placed({ ok: true, id: 'o1', at: 0 }));
    expect(reviewing()).toBe(false);
    expect(screen.getByText('Order’s in.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Receipt, 1 item, $3.78' })).toBeOnTheScreen();
  });

  it('keeps the receipt tile out of reach while it leaves for the tab', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await fireEvent.press(screen.getByRole('button', { name: 'View order, 1 item, $3.50' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Open tab · $3.78' }));
    await act(async () => bar.placed({ ok: true, id: 'o1', at: 0 }));
    const receipt = { name: 'Receipt, 1 item, $3.78' };
    expect(screen.getByRole('button', receipt)).toBeOnTheScreen();

    await act(async () => bar.store.getState().setRound({ hole: 4 }));
    expect(screen.getByRole('button', { name: 'Your tab, $3.78 so far' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', receipt)).toBeNull();
    expect(
      screen.getByRole('button', { ...receipt, includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByRole('button', { ...receipt, includeHiddenElements: true })).toBeNull();
  });

  it('swaps the list to another category', async () => {
    await open();
    await act(async () => jest.advanceTimersByTime(600));
    expect(screen.queryByRole('button', { name: 'Add Fries' })).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Snacks' }));
    expect(screen.getByRole('button', { name: 'Add Fries' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add Coca-Cola' })).toBeNull();
  });
});
