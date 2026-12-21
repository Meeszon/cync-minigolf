import { t } from '@/copy';

export function ticketView(coupons: number, freeNames: readonly string[]) {
  const { prize, any, anyLabel, usedOn, usedLabel } = t().order.coupon;
  const title = prize(coupons);
  if (freeNames.length === 0) {
    return { title, line: any(coupons), label: anyLabel(coupons), used: false };
  }
  const names = [...new Set(freeNames)];
  const more = coupons - freeNames.length;
  return {
    title,
    line: usedOn(names, more),
    label: usedLabel(coupons, names, more),
    used: more === 0,
  };
}
