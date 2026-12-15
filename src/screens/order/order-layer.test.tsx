import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import type { GlideScreen } from '@/components/motion';
import { roundPage, setScoresShown } from '@/screens/round/round-page';
import { providersFor } from '@/testing/providers';

import { OrderLayer } from './order-layer';
import { closeOrder, openOrder, orderPage } from './order-page';
import { useOrderCover } from './use-order-cover';

let mockBuilds = 0;
let mockRenders = 0;
jest.mock('@/round/app-round', () => ({
  useRound: (select: (state: object) => unknown) =>
    select({ round: null, game: null, enteredRound: false }),
}));
jest.mock('./order-screen', () => ({
  OrderScreen: function OrderScreen(props: { onBack: () => void; onScores: () => void }) {
    const { Text } = jest.requireActual('react-native');
    mockRenders += 1;
    jest.requireActual('react').useEffect(() => {
      mockBuilds += 1;
    }, []);
    return (
      <>
        <Text>Order</Text>
        <Text onPress={props.onBack}>Centre</Text>
        <Text onPress={props.onScores}>Scores</Text>
      </>
    );
  },
}));

beforeEach(() => {
  mockBuilds = 0;
  mockRenders = 0;
  orderPage.setState({ open: false, built: false });
  setScoresShown(false);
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

  it('shows and hides without rendering the page again', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    await act(async () => openOrder());
    const renders = mockRenders;

    await act(async () => closeOrder());
    await act(async () => openOrder());

    expect(mockRenders).toBe(renders);
  });

  it('leads back to the hole from the centre, even when opened from Scores', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    await act(async () => {
      setScoresShown(true);
      openOrder();
    });
    await fireEvent.press(screen.getByText('Centre'));
    expect(orderPage.getState().open).toBe(false);
    expect(roundPage.getState().scores).toBe(false);
  });

  it('shows Scores under it from the Scores tab', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    await act(async () => openOrder());
    await fireEvent.press(screen.getByText('Scores'));
    expect(orderPage.getState().open).toBe(false);
    expect(roundPage.getState().scores).toBe(true);
  });
});

const afterGlide = () => act(() => new Promise((done) => setTimeout(done, 300)));

describe('useOrderCover', () => {
  const glide = () => ({ cover: jest.fn(), uncover: jest.fn() }) as unknown as GlideScreen;

  it('glides the screen out as Order opens, covers it once Order is in, and back as it closes', async () => {
    const g = glide();
    const { result } = await renderHook(() => useOrderCover(g));
    await act(async () => result.current.open());
    expect(g.cover).toHaveBeenCalledWith(-1);
    expect(result.current.covered).toBe(false);
    await afterGlide();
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
    await afterGlide();
    expect(under.current.covered).toBe(true);

    await act(async () => closeOrder());
    expect(other.uncover).not.toHaveBeenCalled();
  });
});
