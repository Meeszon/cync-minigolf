import { courseOf, hasCourses, holesOf, parOf } from '@/venue/course';
import type { CourseId, Venue } from '@/venue/types';

import { statsCopy } from './stats-copy';

/** A course picked on Stats, and the default it was picked over. */
export interface CoursePick {
  course: CourseId;
  over: CourseId;
}

/** A row in the course sheet. */
export interface CourseChoice {
  id: CourseId;
  name: string;
  line: string;
}

/** The courses to pick from; none where the venue has one. */
export function courseChoices(venue: Venue): CourseChoice[] {
  if (!hasCourses(venue)) return [];
  return (venue.courses ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    line: statsCopy.courseLine(holesOf(c), parOf(c)),
  }));
}

/**
 * The course the ground shows (the round's, else the phone's pick, else the first), unless one
 * was picked here over that same default: a round moving to another course starts over from it.
 */
export function shownCourse(
  venue: Venue,
  ground: CourseId | null,
  pick: CoursePick | null,
): CourseId | undefined {
  if (!hasCourses(venue)) return undefined;
  const fallback = courseOf(venue, ground)?.id;
  if (pick && pick.over === fallback && courseOf(venue, pick.course)?.id === pick.course) {
    return pick.course;
  }
  return fallback;
}
