import { t } from '@/copy';

/** `usedOn`: the name of what it paid for; null while it is unused. */
export function ticketView(usedOn: string | null) {
  const { prize, any, anyLabel, usedOn: on, usedLabel } = t().order.coupon;
  if (usedOn === null) return { title: prize, line: any, label: anyLabel(prize) };
  return { title: prize, line: on(usedOn), label: usedLabel(prize, usedOn) };
}
