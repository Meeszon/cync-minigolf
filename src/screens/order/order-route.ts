import { colorsOf, type GameState, type Round } from '@/domain';

export function couponPrint(round: Round | null, game: GameState | null): string | null {
  const earner = round?.balls.find((b) => b.id === game?.coupon?.ball);
  return earner ? colorsOf(earner.colorName).print : null;
}
