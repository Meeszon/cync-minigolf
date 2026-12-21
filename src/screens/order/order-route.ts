import { colorsOf, type GameState, type Round } from '@/domain';

export function couponPrint(round: Round | null, game: GameState | null): string | null {
  const coupon = game?.coupons.find((c) => !c.redeemed);
  const earner = round?.balls.find((b) => b.id === coupon?.ball);
  return earner ? colorsOf(earner.colorName).print : null;
}
