// Shared by the simulator and the desk round, so neither imports the other.

export type AutoplaySpeed = 1 | 5 | 20;
export const AUTOPLAY_SPEEDS: readonly AutoplaySpeed[] = [1, 5, 20];

/** The round the front desk has open, so the real Join screen always has a code that works. */
export interface DeskRound {
  joinCode: string;
  ballCount: number;
  /** Autoplay starts at this speed once a phone claims its ball. */
  speed: AutoplaySpeed;
  /** Unset: every new round is a different one. */
  seed?: number;
}
