import { orderStore } from '@/order/app-order';

let landed = false;

orderStore.subscribe((state, last) => {
  if (state.coupon?.id !== last.coupon?.id) landed = false;
});

export const couponLanding = {
  done: () => landed,
  finish: () => {
    landed = true;
  },
};
