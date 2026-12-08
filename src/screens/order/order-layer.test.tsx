import { act, render, renderHook, screen } from '@testing-library/react-native';

import type { GlideScreen } from '@/components/motion';
import { providersFor } from '@/testing/providers';

import { OrderLayer } from './order-layer';
import { closeOrder, openOrder, orderPage } from './order-page';
import { useOrderCover } from './use-order-cover';

let mockBuilds = 0;
jest.mock('@/round/app-round', () => ({
  useRound: (select: (state: object) => unknown) =>
    select({ round: null, game: null, enteredRound: false }),
}));
jest.mock('./order-screen', () => ({
  OrderScreen: function OrderScreen() {
    const { Text } = jest.requireActual('react-native');
    jest.requireActual('react').useEffect(() => {
      mockBuilds += 1;
    }, []);
    return <Text>Order</Text>;
  },
}));

beforeEach(() => {
  mockBuilds = 0;
  orderPage.setState({ open: false, built: false });
});

describe('the Order layer', () => {
  it('is built the first time it opens, then only shown and hidden', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    expect(screen.queryByText('Order')).toBeNull();

    await act(async () => openOrder());
    await act(async () => closeOrder());
    await act(async () => openOrder());

    expect(screen.getByText('Order')).toBeTruthy();
    expect(mockBuilds).toBe(1);
  });
});

describe('useOrderCover', () => {
  const glide = () => ({ cover: jest.fn(), uncover: jest.fn() }) as unknown as GlideScreen;

  it('glides the screen out as Order opens and back in as it closes', async () => {
    const g = glide();
    const { result } = await renderHook(() => useOrderCover(g));
    await act(async () => result.current.open());
    expect(g.cover).toHaveBeenCalledWith(-1);
    expect(result.current.covered).toBe(true);

    await act(async () => closeOrder());
    expect(g.uncover).toHaveBeenCalledWith(1);
    expect(result.current.covered).toBe(false);
  });

  it('opens once on a double tap, and leaves a screen it did not cover alone', async () => {
    const opener = glide();
    const other = glide();
    const { result } = await renderHook(() => useOrderCover(opener));
    const { result: under } = await renderHook(() => useOrderCover(other));
    await act(async () => {
      result.current.open();
      result.current.open();
    });
    expect(opener.cover).toHaveBeenCalledTimes(1);
    expect(under.current.covered).toBe(true);

    await act(async () => closeOrder());
    expect(other.uncover).not.toHaveBeenCalled();
  });
});
