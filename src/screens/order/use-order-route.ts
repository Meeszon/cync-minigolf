import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect } from 'react';

import { openOrder } from '@/navigation/order-page';
import { orderStore } from '@/order/app-order';
import { tableFrom } from '@/order/table-code';

export function useOrderRoute() {
  const { table } = useLocalSearchParams<{ table?: string }>();
  const navigation = useNavigation();
  useEffect(() => {
    const found = table ? tableFrom(table) : null;
    if (found !== null) orderStore.getState().setTable(found);
    openOrder();
    // router.canGoBack() is false until the navigator is ready, as on a cold start from the link.
    if (navigation.canGoBack()) router.back();
    else router.replace('/');
  }, [navigation, table]);
}
