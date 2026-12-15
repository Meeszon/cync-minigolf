import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { openOrder } from '@/navigation/order-page';
import { orderStore } from '@/order/app-order';
import { tableFrom } from '@/order/table-code';

/** A table's scanned link: sets the table, opens Order as a layer and leaves the link behind. */
export function useOrderRoute() {
  const { table } = useLocalSearchParams<{ table?: string }>();
  useEffect(() => {
    const found = table ? tableFrom(table) : null;
    if (found !== null) orderStore.getState().setTable(found);
    openOrder();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [table]);
}
