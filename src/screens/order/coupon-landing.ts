import { orderStore } from '@/order/app-order';

let landed = false;

orderStore.subscribe((state) => {
  if (!state.round?.coupon) landed = false;
});

/** The ticket lands once per coupon, also when Order is left and opened again. */
export const couponLanding = {
  done: () => landed,
  finish: () => {
    landed = true;
  },
};
