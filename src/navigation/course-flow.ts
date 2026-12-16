import { hasCourses } from '@/venue/course';
import type { Venue } from '@/venue/types';

export type PickRoute = '/pick-course' | '/pick-ball';

export function firstPickRoute(venue: Venue): PickRoute {
  return hasCourses(venue) ? '/pick-course' : '/pick-ball';
}

export function pickBallBack(venue: Venue): 'course' | 'leave' {
  return hasCourses(venue) ? 'course' : 'leave';
}
