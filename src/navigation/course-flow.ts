import type { BallId, Player, Round } from '@/domain';
import { hasCourses } from '@/venue/course';
import type { Venue, VenueId } from '@/venue/types';
import { venues } from '@/venue/venues';

export type PickRoute = '/pick-course' | '/pick-ball';

type SetupRoute = PickRoute | '/round';

interface SetupDone {
  coursePicked: boolean;
  ballClaimed: boolean;
  ballNamed: boolean;
  enteredRound: boolean;
}

export function firstPickRoute(venue: Venue): PickRoute {
  return hasCourses(venue) ? '/pick-course' : '/pick-ball';
}

export function joinedVenue(round: Pick<Round, 'venue'> | null, worn: VenueId): Venue {
  return venues[round?.venue ?? worn];
}

export function pickBallBack(venue: Venue): 'course' | 'leave' {
  return hasCourses(venue) ? 'course' : 'leave';
}

export function nextRoundRoute(venue: Venue): '/pick-course' | '/round' {
  return hasCourses(venue) ? '/pick-course' : '/round';
}

export function seatedIn(players: readonly Player[] | undefined, claimedBall: BallId | null) {
  return players?.some((p) => p.ball === claimedBall && p.named) ?? false;
}

export function inNextRoundSetup(seated: boolean, enteredRound: boolean): boolean {
  return seated && !enteredRound;
}

export function afterCourseRoute(seated: boolean): '/pick-ball' | '/round' {
  return seated ? '/round' : '/pick-ball';
}

export function resumedRoutes(
  venue: Venue,
  { coursePicked, ballClaimed, ballNamed, enteredRound }: SetupDone,
): SetupRoute[] {
  const first = firstPickRoute(venue);
  const routes: SetupRoute[] = [first];
  if (first === '/pick-course') {
    const nextRoundSetup = ballClaimed && ballNamed && !coursePicked && !enteredRound;
    if (nextRoundSetup) return routes;
    if (coursePicked || ballClaimed || enteredRound) routes.push('/pick-ball');
  }
  if (enteredRound) routes.push('/round');
  return routes;
}
