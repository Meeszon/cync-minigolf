import { t } from '@/copy';
import type { OrderRejection } from '@/order/types';

export interface RefusedCopy {
  title: string;
  line: string;
}

export type RefusedDuring = 'order' | 'payment' | 'card';

export function refusedCopy(reason: OrderRejection, during: RefusedDuring): RefusedCopy {
  const { order, [during]: own } = t().order.refused;
  const words: Record<OrderRejection, RefusedCopy> = { ...order, ...own };
  return words[reason];
}
