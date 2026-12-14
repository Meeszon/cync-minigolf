import { hasCourses } from '@/venue/course';
import type { Venue } from '@/venue/types';

export type PickRoute = '/pick-course' | '/pick-ball';

/** Where a joined round goes first: Pick your course where the venue has courses (PAR). */
export function firstPickRoute(venue: Venue): PickRoute {
  return hasCourses(venue) ? '/pick-course' : '/pick-ball';
}

/** Pick your ball's Back: to Pick your course, or out of the round to Join. */
export function pickBallBack(venue: Venue): 'course' | 'leave' {
  return hasCourses(venue) ? 'course' : 'leave';
}
