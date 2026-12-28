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
jest.mock('./table-scanner', () => ({
  TableScanner: ({ open, onClose }: { open: boolean; onClose: () => void }) => {
    const { Text } = jest.requireActual('react-native');
    const { orderStore } = jest.requireMock('@/order/app-order');
    const find = () => {
      orderStore.getState().setTable(12);
      onClose();
    };
    return open ? <Text onPress={find}>Scanner finds table 12</Text> : null;
  },
}));

const bar: ReturnType<typeof testOrderStore> = jest.requireMock('@/order/app-order').bar;

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const tile = (place: string) =>
  screen.getByRole('button', { name: `Bring it to: ${place}. Change` });

describe('where Your order is brought', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(async () => bar.store.getState().clear());
    jest.useRealTimers();
  });

  it('changes from its tile to a scanned table and back, staying on Your order', async () => {
    await bar.store.ready;
    bar.store.getState().seeHelp();
    bar.store.getState().setRound({ hole: 3 });
    await render(<OrderScreen centre={{ kind: 'join' }} onBack={jest.fn()} couponPrint={null} />, {
      wrapper: providersFor(),
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await fireEvent.press(screen.getByRole('button', { name: 'View order, 1 item, $3.50' }));

    await fireEvent.press(tile('Where you’re playing'));
    await fireEvent.press(screen.getByTestId('place-table'));
    await wait(1000);
    await fireEvent.press(screen.getByText('Scanner finds table 12'));

    await fireEvent.press(tile('Table 12'));
    await fireEvent.press(screen.getByTestId('place-hole'));
    await wait(1000);
    expect(tile('Where you’re playing')).toBeOnTheScreen();
    expect(screen.getByLabelText('Back to the menu')).toBeOnTheScreen();
  });
});
