import { hasCourses } from '@/venue/course';
import type { Venue } from '@/venue/types';

export type PickRoute = '/pick-course' | '/pick-ball';

type SetupRoute = PickRoute | '/round';

interface SetupDone {
  coursePicked: boolean;
  ballClaimed: boolean;
  enteredRound: boolean;
}

export function firstPickRoute(venue: Venue): PickRoute {
  return hasCourses(venue) ? '/pick-course' : '/pick-ball';
}

export function pickBallBack(venue: Venue): 'course' | 'leave' {
  return hasCourses(venue) ? 'course' : 'leave';
}

export function resumedRoutes(
  venue: Venue,
  { coursePicked, ballClaimed, enteredRound }: SetupDone,
): SetupRoute[] {
  const first = firstPickRoute(venue);
  const routes: SetupRoute[] = [first];
  if (first === '/pick-course' && (coursePicked || ballClaimed || enteredRound)) {
    routes.push('/pick-ball');
  }
  if (enteredRound) routes.push('/round');
  return routes;
}
