/** What the round's coupon gives. */
export const COUPON_PRIZE = 'Free drink';

/** `usedOn`: the name of what it paid for; null while it is unused. */
export function ticketView(usedOn: string | null) {
  if (usedOn === null) {
    return {
      title: COUPON_PRIZE,
      line: 'Any drink, on the house',
      label: `${COUPON_PRIZE}, any drink, on the house`,
    };
  }
  return {
    title: COUPON_PRIZE,
    line: `On your ${usedOn}`,
    label: `${COUPON_PRIZE}, on the house, used on your ${usedOn}`,
  };
}
