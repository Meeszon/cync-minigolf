import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import type { GlideScreen } from '@/components/motion';
import { closeOrder, closeOrderToStats, openOrder, orderPage } from '@/navigation/order-page';
import { roundPage, setScoresShown } from '@/navigation/round-page';
import { useOrderCover } from '@/navigation/use-order-cover';
import { providersFor } from '@/testing/providers';

import { OrderLayer } from './order-layer';

let mockBuilds = 0;
let mockRenders = 0;
// Each screen keeps the focus it was made with.
let mockFocused = true;
jest.mock('expo-router', () => ({
  useNavigation: () => {
    const [focused] = jest.requireActual('react').useState(mockFocused);
    return { isFocused: () => focused };
  },
}));
jest.mock('@/round/app-round', () => ({
  useRound: (select: (state: object) => unknown) =>
    select({ round: null, game: null, enteredRound: false }),
}));
jest.mock('./order-screen', () => ({
  OrderScreen: function OrderScreen(props: {
    onBack: () => void;
    onStats: () => void;
    onScores: () => void;
  }) {
    const { Text } = jest.requireActual('react-native');
    mockRenders += 1;
    jest.requireActual('react').useEffect(() => {
      mockBuilds += 1;
    }, []);
    return (
      <>
        <Text>Order</Text>
        <Text onPress={props.onBack}>Centre</Text>
        <Text onPress={props.onStats}>Stats</Text>
        <Text onPress={props.onScores}>Scores</Text>
      </>
    );
  },
}));

beforeEach(() => {
  mockBuilds = 0;
  mockRenders = 0;
  mockFocused = true;
  orderPage.setState({ open: false, built: false, toStats: false });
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

  it('closes for Stats from the Stats tab, leaving Scores as it was', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    await act(async () => openOrder());
    await fireEvent.press(screen.getByText('Stats'));
    expect(orderPage.getState()).toMatchObject({ open: false, toStats: true });
    expect(roundPage.getState().scores).toBe(false);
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

  it('opens Stats from the screen under Order, whose content stays out till Stats goes', async () => {
    const g = glide();
    const onStats = jest.fn();
    const { result } = await renderHook(() => useOrderCover(g, onStats));
    await act(async () => result.current.open());

    await act(async () => closeOrderToStats());
    expect(onStats).toHaveBeenCalledTimes(1);
    expect(g.uncover).not.toHaveBeenCalled();
  });

  it('opens Stats under a link-opened Order too, from the screen showing', async () => {
    const onStats = jest.fn();
    const hidden = jest.fn();
    await renderHook(() => useOrderCover(glide(), onStats));
    mockFocused = false;
    await renderHook(() => useOrderCover(glide(), hidden));
    await act(async () => openOrder());

    await act(async () => closeOrderToStats());
    expect(onStats).toHaveBeenCalledTimes(1);
    expect(hidden).not.toHaveBeenCalled();
  });

  it('only closes on Stats itself, which has no way to Stats: its content comes back', async () => {
    const g = glide();
    const { result } = await renderHook(() => useOrderCover(g));
    await act(async () => result.current.open());

    await act(async () => closeOrderToStats());
    expect(g.uncover).toHaveBeenCalledWith(1);
  });

  it('leaves Stats alone when Order closes any other way', async () => {
    const onStats = jest.fn();
    const { result } = await renderHook(() => useOrderCover(glide(), onStats));
    await act(async () => result.current.open());
    await act(async () => closeOrder());
    await renderHook(() => useOrderCover(glide(), onStats));
    expect(onStats).not.toHaveBeenCalled();
  });
});
