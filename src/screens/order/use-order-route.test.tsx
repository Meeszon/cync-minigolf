import { act, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { closeOrder, orderPage } from '@/navigation/order-page';
import type { testOrderStore } from '@/testing/order-store';

import { useOrderRoute } from './use-order-route';

jest.unmock('expo-router');
jest.mock('@/order/app-order', () => ({
  orderStore: jest.requireActual('@/testing/order-store').testOrderStore().store,
}));

const { orderStore }: { orderStore: ReturnType<typeof testOrderStore>['store'] } =
  jest.requireMock('@/order/app-order');

const LOADED_MS = 20;

function LayoutOnceLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), LOADED_MS);
    return () => clearTimeout(timer);
  }, []);
  return loaded ? <Stack /> : null;
}

async function openApp(initialUrl: string) {
  const app = await renderRouter(
    {
      _layout: { unstable_settings: { anchor: 'index' }, default: LayoutOnceLoaded },
      index: () => <Text>Join</Text>,
      round: () => <Text>Round</Text>,
      order: function OrderLink() {
        useOrderRoute();
        return null;
      },
    },
    { initialUrl },
  );
  await act(async () => jest.advanceTimersByTime(LOADED_MS));
  return app;
}

describe('a table link', () => {
  beforeEach(async () => {
    await orderStore.ready;
    orderStore.getState().clear();
    closeOrder();
  });

  it('opens Order at its table over the round, and changes the table while Order is open', async () => {
    const app = await openApp('/');
    await act(async () => router.push('/round'));

    for (const table of [12, 7]) {
      await act(async () => router.navigate(`/order?table=${table}`));
      expect(orderStore.getState().table).toBe(table);
      expect(orderPage.getState().open).toBe(true);
      expect(app.getPathname()).toBe('/round');
    }
  });

  it('opens Order over the one Join when it starts the app', async () => {
    await openApp('/order?table=12');
    expect(orderStore.getState().table).toBe(12);
    expect(orderPage.getState().open).toBe(true);
    expect(screen.getByText('Join')).toBeOnTheScreen();
    expect(router.canGoBack()).toBe(false);
  });
});
