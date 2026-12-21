import { orderStore } from '@/order/app-order';

let landed = false;

orderStore.subscribe((state, last) => {
  const added = state.coupons.some((coupon) => !last.coupons.some((c) => c.id === coupon.id));
  if (added) landed = false;
});

export const couponLanding = {
  done: () => landed,
  finish: () => {
    landed = true;
  },
};
