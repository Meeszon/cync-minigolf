import { act, render, screen } from '@testing-library/react-native';
import { TextInput } from 'react-native';

import { useCardFill } from '@/order/card-fill';
import { providersFor } from '@/testing/providers';
import { testOrderStore } from '@/testing/order-store';

import { CardsSheet } from './cards-sheet';

const mockBar = testOrderStore();

jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  return {
    useOrder: (selector: (state: unknown) => unknown) => useStore(mockBar.store, selector),
  };
});

const numberField = () => screen.getByLabelText('Card number', { includeHiddenElements: true });
const focus = jest.spyOn(TextInput.prototype, 'focus');
const asksForKeyboard = () => focus.mock.calls.length > 0 || numberField().props.autoFocus === true;

describe('CardsSheet', () => {
  it('raises the keyboard when it opens, and never again once closed', async () => {
    jest.useFakeTimers();
    await mockBar.store.ready;
    const sheet = (open: boolean) => <CardsSheet open={open} onClose={jest.fn()} />;
    const { rerender } = await render(sheet(true), { wrapper: providersFor() });
    expect(asksForKeyboard()).toBe(true);

    focus.mockClear();
    await rerender(sheet(false));
    await act(async () => jest.advanceTimersByTime(1000));
    expect(asksForKeyboard()).toBe(false);

    await rerender(sheet(true));
    expect(focus).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('leaves the keyboard down when the card comes prefilled', async () => {
    await mockBar.store.ready;
    useCardFill.setState({ prefilled: true });
    focus.mockClear();
    await render(<CardsSheet open onClose={jest.fn()} />, { wrapper: providersFor() });
    expect(asksForKeyboard()).toBe(false);
    useCardFill.setState({ prefilled: false });
  });
});
