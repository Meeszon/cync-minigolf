import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface OrderPageState {
  open: boolean;
  /** Built the first time it opens, then kept, so it opens without building again. */
  built: boolean;
}

export const orderPage = createStore<OrderPageState>()(() => ({ open: false, built: false }));

export const openOrder = () => orderPage.setState({ open: true, built: true });

export const closeOrder = () => orderPage.setState({ open: false });

export function useOrderPage<T>(selector: (state: OrderPageState) => T): T {
  return useStore(orderPage, selector);
}
