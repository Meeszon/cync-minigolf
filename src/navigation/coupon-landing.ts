import { orderStore } from '@/order/app-order';

let landed = false;

orderStore.subscribe((state) => {
  if (!state.round?.coupon) landed = false;
});

export const couponLanding = {
  done: () => landed,
  finish: () => {
    landed = true;
  },
};
