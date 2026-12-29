import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useOrder } from '@/order/app-order';

import { statusView, type StatusView } from './order-view';
import { useKept } from './use-kept';

export function useStatus(covered: boolean): StatusView {
  const { tab, paid, table, round } = useOrder(
    useShallow(({ tab, paid, table, round }) => ({ tab, paid, table, round })),
  );
  const status = useMemo(() => statusView({ tab, paid, table, round }), [tab, paid, table, round]);
  // A status that enters under a sheet can stay unpainted on iOS until the next touch.
  return useKept(status, !covered);
}
