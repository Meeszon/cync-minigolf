import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { TextInput } from 'react-native';

import { fillCard, useCardFill } from '@/order/card-fill';
import type { CardAdded } from '@/order/types';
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

// Endless motion never settles under Jest.
jest.mock('./spinner', () => ({ Spinner: () => null }));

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

  it('is busy while a card is added, then says why it was not', async () => {
    await mockBar.store.ready;
    let answer: (added: CardAdded) => void = () => undefined;
    const addCard = () => new Promise<CardAdded>((resolve) => (answer = resolve));
    mockBar.store.setState({ addCard });
    const onClose = jest.fn();
    await render(<CardsSheet open onClose={onClose} />, { wrapper: providersFor() });
    await act(async () =>
      fillCard({ number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' }),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }));
    expect(screen.getByLabelText('Adding your card')).toBeOnTheScreen();

    await act(async () => answer({ ok: false, reason: 'unreachable' }));
    expect(screen.queryByLabelText('Adding your card')).toBeNull();
    expect(
      screen.getByLabelText('No connection. Your card wasn’t added. Try again.'),
    ).toBeOnTheScreen();
    expect(onClose).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }));
    await act(async () => answer({ ok: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
