import type { CourseId } from '@/domain';

export type Period = 'today' | 'week' | 'month';

export interface FinishedPlayer {
  name: string;
  color: string;
  vsPar: number;
  holesInOne: number;
  you?: boolean;
}

export interface FinishedRound {
  id: string;
  endedAt: number;
  courseId?: CourseId;
  players: readonly FinishedPlayer[];
}

export interface PhoneRound extends FinishedRound {
  venueId: string;
  joinCode: string;
}

export interface StatsService {
  venueHistory(venueId: string, now: number): Promise<FinishedRound[]>;
}
