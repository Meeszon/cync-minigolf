export type AutoplaySpeed = 1 | 4 | 5 | 20;
export const AUTOPLAY_SPEEDS: readonly AutoplaySpeed[] = [1, 5, 20];

export interface DeskRound {
  joinCode: string;
  ballCount: number;
  speed: AutoplaySpeed;
  seed?: number;
}
