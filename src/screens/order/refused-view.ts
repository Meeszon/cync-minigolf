import { t } from '@/copy';
import type { OrderRejection } from '@/order/types';

export interface RefusedCopy {
  title: string;
  line: string;
}

export function refusedCopy(reason: OrderRejection, during: 'order' | 'payment'): RefusedCopy {
  const { order, payment } = t().order.refused;
  const words: Record<OrderRejection, RefusedCopy> =
    during === 'order' ? order : { ...order, ...payment };
  return words[reason];
}
