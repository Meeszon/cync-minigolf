import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { orderStore } from '@/order/app-order';
import { tableFrom } from '@/order/table-code';
import { openOrder } from '@/screens/order/order-page';

/** A table's code scanned with the phone's camera: sets the table, then Order opens as a layer. */
export default function OrderLink() {
  const { table } = useLocalSearchParams<{ table?: string }>();
  useEffect(() => {
    const found = table ? tableFrom(table) : null;
    if (found !== null) orderStore.getState().setTable(found);
    openOrder();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [table]);
  return null;
}
