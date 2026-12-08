import type { OrderRejection } from '@/order/types';

export interface RefusedCopy {
  title: string;
  line: string;
}

const ORDER: Record<OrderRejection, RefusedCopy> = {
  declined: { title: 'Card declined.', line: 'Nothing was held. Try another card.' },
  couponUsed: { title: 'Coupon already used.', line: 'Someone in your group got it first.' },
  unreachable: { title: 'No connection.', line: 'Nothing was held. Try again.' },
};

// The tab's hold stays when a payment fails, so here it is about the payment.
const PAYMENT: Record<OrderRejection, RefusedCopy> = {
  ...ORDER,
  declined: { title: 'Card declined.', line: 'Nothing was paid. Try another card.' },
  unreachable: { title: 'No connection.', line: 'Nothing was paid. Try again.' },
};

export const refusedCopy = (reason: OrderRejection, during: 'order' | 'payment'): RefusedCopy =>
  (during === 'order' ? ORDER : PAYMENT)[reason];
