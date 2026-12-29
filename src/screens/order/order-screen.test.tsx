import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { testOrderStore } from '@/testing/order-store';
import { providersFor } from '@/testing/providers';

import { LayerShown } from './layer-shown';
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
jest.mock('./order-sheets', () => {
  const { Text } = jest.requireActual('react-native');
  return { OrderSheets: ({ sheet }: { sheet: string | null }) => <Text>{`Sheet: ${sheet}`}</Text> };
});
// Endless motion never settles under Jest.
jest.mock('./spinner', () => ({ Spinner: () => null }));

const bar: ReturnType<typeof testOrderStore> = jest.requireMock('@/order/app-order').bar;
const VISA = { number: '4242 4242 4242 4242', expires: '08/98', cvc: '123', zip: '10001' };

async function open() {
  await bar.store.ready;
  bar.store.getState().seeHelp();
  await bar.store.getState().addCard(VISA);
  bar.store.getState().setRound({ hole: 3 });
  await render(<OrderScreen centre={{ kind: 'join' }} onBack={jest.fn()} />, {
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

  it('says so when nothing is on the menu, and asks again', async () => {
    await open();
    const { menu, loadMenu } = bar.store.getState();
    const again = jest.fn();
    await act(async () => bar.store.setState({ menu: [], loadMenu: again }));
    expect(screen.getByText('Nothing on the menu right now.')).toBeOnTheScreen();
    expect(screen.queryByRole('tablist', { name: 'Menu' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(again).toHaveBeenCalledTimes(1);
    await act(async () => bar.store.setState({ menu, loadMenu }));
  });

  it.each([
    ['empty', { menu: [], menuFailed: false }],
    ['not loaded', { menu: null, menuFailed: true }],
  ])('keeps the open tab in reach while the menu is %s', async (_, without) => {
    await open();
    const { menu, loadMenu } = bar.store.getState();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await act(async () => {
      const placed = bar.store.getState().place();
      bar.placed({ ok: true, id: 'o1', at: 0 });
      await placed;
      bar.store.getState().setRound({ hole: 4 });
      bar.store.setState({ ...without, loadMenu: jest.fn() });
    });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Your tab, $3.78 so far' }));
    expect(screen.getByText('Sheet: tab')).toBeOnTheScreen();
    await act(async () => bar.store.setState({ menu, loadMenu, menuFailed: false }));
  });

  it('has no tabs with one category', async () => {
    await open();
    const { menu } = bar.store.getState();
    await act(async () => bar.store.setState({ menu: menu!.slice(0, 1) }));
    expect(screen.getByRole('button', { name: 'Add Coca-Cola' })).toBeOnTheScreen();
    expect(screen.queryByRole('tab', { name: 'Drinks' })).toBeNull();
    await act(async () => bar.store.setState({ menu }));
  });

  it('stops adding at 99 of one item', async () => {
    await open();
    await act(async () => bar.store.setState({ cart: [{ item: 'cola', count: 98 }] }));
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    expect(screen.getByRole('button', { name: 'Add Coca-Cola' })).toBeDisabled();
    expect(screen.getByLabelText('99 in your order')).toBeOnTheScreen();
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

describe("Order's help", () => {
  const page = (shown: boolean) => (
    <LayerShown value={shown}>
      <OrderScreen centre={{ kind: 'join' }} onBack={jest.fn()} />
    </LayerShown>
  );
  const show = async () => {
    await bar.store.ready;
    const { rerender } = await render(page(true), { wrapper: providersFor() });
    return (shown: boolean) => rerender(page(shown));
  };
  const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
  const gotIt = () => screen.queryByRole('button', { name: 'Got it' });

  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(async () => bar.store.getState().clear());
    jest.useRealTimers();
  });

  it('opens by itself the first time in a visit only', async () => {
    const turn = await show();
    expect(gotIt()).toBeNull();
    await wait(1000);
    await fireEvent.press(gotIt()!);

    await turn(false);
    await turn(true);
    await wait(2000);
    expect(gotIt()).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Help' }));
    expect(gotIt()).toBeOnTheScreen();
  });

  it('waits for a coupon that lands meanwhile', async () => {
    await show();
    await wait(500);
    await act(async () => bar.store.getState().setCoupons([{ id: 'c1', roundId: 'r1' }]));
    await wait(580);
    expect(gotIt()).toBeNull();
    await wait(1000);
    expect(gotIt()).toBeOnTheScreen();
  });

  it('keeps its turn when Order is left before it opens', async () => {
    const turn = await show();
    await wait(300);
    await turn(false);
    await wait(2000);
    expect(gotIt()).toBeNull();
    await turn(true);
    await wait(1000);
    expect(gotIt()).toBeOnTheScreen();
  });

  it('waits while Your order is up', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Add Coca-Cola' }));
    await fireEvent.press(screen.getByRole('button', { name: 'View order, 1 item, $3.50' }));
    await wait(2000);
    expect(gotIt()).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to the menu' }));
    await wait(1000);
    expect(gotIt()).toBeOnTheScreen();
  });

  it('is put away with Order, for the next visitor', async () => {
    const turn = await show();
    await wait(1000);
    await turn(false);
    await act(async () => bar.store.getState().clear());
    await turn(true);
    expect(gotIt()).toBeNull();
    await wait(1000);
    expect(gotIt()).toBeOnTheScreen();
  });
});
