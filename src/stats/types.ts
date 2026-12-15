import type { CourseId } from '@/domain';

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
  /** The course it ended on, where the venue has several (PAR). */
  courseId?: CourseId;
  /** In group order. */
  players: readonly FinishedPlayer[];
}

/** A round this phone played to the end, kept on the phone. */
export interface PhoneRound extends FinishedRound {
  venueId: string;
  joinCode: string;
}

/** The venue's finished rounds. */
export interface StatsService {
  /** The venue's finished rounds of the last 30 days up to `now`, every course, oldest first. */
  venueHistory(venueId: string, now: number): Promise<FinishedRound[]>;
}
