export type Period = 'today' | 'week' | 'month';

export interface FinishedPlayer {
  name: string;
  /** The ball's colour name (`colorsOf`). */
  color: string;
  vsPar: number;
  holesInOne: number;
  /** This phone's claimed ball. */
  you?: boolean;
}

export interface FinishedRound {
  id: string;
  /** Epoch ms. */
  endedAt: number;
  /** In group order. */
  players: readonly FinishedPlayer[];
}

/** A round this phone played to the end, kept on the phone. */
export interface PhoneRound extends FinishedRound {
  venueId: string;
  joinCode: string;
}
