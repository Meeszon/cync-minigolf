import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface OrderPageState {
  open: boolean;
  /** Built the first time it opens, then kept, so it opens without building again. */
  built: boolean;
  /** Closed by the Stats tab: the screen under it opens Stats. */
  toStats: boolean;
}

export const orderPage = createStore<OrderPageState>()(() => ({
  open: false,
  built: false,
  toStats: false,
}));

export const openOrder = () => orderPage.setState({ open: true, built: true, toStats: false });

export const closeOrder = () => orderPage.setState({ open: false, toStats: false });

export const closeOrderToStats = () => orderPage.setState({ open: false, toStats: true });

export function useOrderPage<T>(selector: (state: OrderPageState) => T): T {
  return useStore(orderPage, selector);
}
