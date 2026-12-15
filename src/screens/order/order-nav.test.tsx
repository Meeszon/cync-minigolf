import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';

import { gameState, type Round } from '@/domain';
import { closeOrder, openOrder, orderPage } from '@/navigation/order-page';
// eslint-disable-next-line import/no-restricted-paths -- checks Order's tabs sit where Join's do
import { JoinScreen } from '@/screens/join/join-screen';
import { providersFor } from '@/testing/providers';
import { layout } from '@/theme/layout';
import { motion } from '@/theme/motion';

import { OrderLayer } from './order-layer';

jest.mock('@/round/app-round', () => {
  const { create } = jest.requireActual('zustand');
  return { useRound: create(() => ({ round: null, game: null, enteredRound: false })) };
});
jest.mock('@/order/app-order', () => {
  const { useStore } = jest.requireActual('zustand');
  const { createOrderStore } = jest.requireActual('@/order/order-store');
  const { memoryStorage } = jest.requireActual('@/round/storage');
  const { backend } = jest.requireActual('@/backend');
  const orderStore = createOrderStore({
    service: {
      ...backend.orderService({ redeemCoupon: async () => ({ ok: true }) }),
      place: async () => ({ ok: true, id: 'o1', at: 0 }),
      closeTab: () => new Promise(() => undefined),
      onDelivered: () => () => undefined,
    },
    storage: memoryStorage(),
    taxPercent: () => 8,
  });
  return {
    orderStore,
    useOrder: (selector: (state: unknown) => unknown) => useStore(orderStore, selector),
  };
});
jest.mock('@/components/ground', () => ({
  ...jest.requireActual('@/components/ground'),
  Ground: () => null,
}));
jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [{ granted: false, canAskAgain: true }, jest.fn(), jest.fn()],
}));
jest.mock('@react-native-masked-view/masked-view', () => {
  const { View } = jest.requireActual('react-native');
  return function MaskedView({ children }: { children: ReactNode }) {
    return <View>{children}</View>;
  };
});
jest.mock('./table-scanner', () => ({ TableScanner: () => null }));
jest.mock('./order-sheets', () => ({ OrderSheets: () => null }));

const { useRound } = jest.requireMock('@/round/app-round');

const round: Round = {
  joinCode: '1234',
  course: { holes: [{ number: 1, par: 2 }] },
  balls: [{ id: 'A', colorName: 'Blue' }],
};
const inRound = { round, game: gameState(round, [], { strokeCap: 9 }), enteredRound: true };
const noRound = { round: null, game: null, enteredRound: false };

const NAV_WIDTH = 375 - 2 * layout.screenInset;

type Host = { type: string; props: Record<string, unknown>; children: (Host | string)[] | null };

function navCells(): ViewStyle[] {
  const find = (node: Host): Host | undefined => {
    if (node.props.accessibilityLabel === 'Main') return node;
    for (const child of node.children ?? []) {
      const found = typeof child === 'string' ? undefined : find(child);
      if (found) return found;
    }
  };
  const nav = find(screen.toJSON() as Host);
  return ((nav?.children ?? []) as Host[]).map(
    (cell) => StyleSheet.flatten(cell.props.style as ViewStyle) ?? {},
  );
}

/**
 * The tabs' centres as Yoga lays the row out. A cell's flex basis is kept from the last pass while
 * it has one (computeFlexBasisForChild); a width is read again each pass. `held` is that memory.
 */
function tabCentres(cells: ViewStyle[], held: (number | undefined)[]): number[] {
  const basis = cells.map((cell, i) => {
    if ((cell.flex ?? 0) > 0) return (held[i] ??= 0);
    const { width } = cell;
    held[i] = typeof width === 'string' ? (parseFloat(width) / 100) * NAV_WIDTH : Number(width);
    return held[i];
  });
  const grow = cells.map((cell) => Math.max(cell.flex ?? 0, 0));
  const free = NAV_WIDTH - basis.reduce((a, b) => a + b, 0);
  const growth = grow.reduce((a, b) => a + b, 0);
  let x = layout.screenInset;
  return basis.map((b, i) => {
    const w = b + (growth ? (free * grow[i]) / growth : 0);
    const centre = x + w / 2;
    x += w;
    return centre;
  });
}

function sides(centres: number[]) {
  return [centres[0], centres[2]].map((c) => Math.round(c * 100) / 100);
}

async function joinTabs() {
  await render(
    <JoinScreen join={async () => 'joined'} onJoined={jest.fn()} onStats={jest.fn()} />,
    {
      wrapper: providersFor(),
    },
  );
  const centres = sides(tabCentres(navCells(), []));
  await screen.unmount();
  return centres;
}

const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

describe("Order's nav", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    orderPage.setState({ open: false, built: false, toStats: false });
    useRound.setState(noRound);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("puts its tabs where Join's are, also once a round it was built in is over", async () => {
    const join = await joinTabs();
    useRound.setState(inRound);
    await render(<OrderLayer />, { wrapper: providersFor() });
    await act(async () => openOrder());
    // Built in the round: the same nav, kept, lays out the round's row first.
    const held: (number | undefined)[] = [];
    tabCentres(navCells(), held);
    await act(async () => closeOrder());

    await act(async () => useRound.setState(noRound));
    await act(async () => openOrder());
    expect(sides(tabCentres(navCells(), held))).toEqual(join);
  });

  it('holds still while Order glides in and out', async () => {
    await render(<OrderLayer />, { wrapper: providersFor() });
    const translated = () => {
      let node = screen.getByTestId('nav-order', { includeHiddenElements: true }).parent;
      const moving: unknown[] = [];
      while (node) {
        const style = StyleSheet.flatten(node.props.style as ViewStyle);
        const transform: object[] = Array.isArray(style?.transform) ? style.transform : [];
        if (transform.some((t) => 'translateX' in t)) moving.push(style);
        node = node.parent;
      }
      return moving;
    };
    await act(async () => openOrder());
    await wait(motion.glide.in / 2);
    expect(translated()).toEqual([]);
    await act(async () => closeOrder());
    await wait(motion.glide.out / 2);
    expect(translated()).toEqual([]);
  });
});
