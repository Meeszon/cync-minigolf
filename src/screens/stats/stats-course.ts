import type { Segment } from '@/components/segmented-tabs';
import { courseOf, hasCourses } from '@/venue/course';
import type { CourseId, Venue } from '@/venue/types';

/** A course picked on Stats, and the default it was picked over. */
export interface CoursePick {
  course: CourseId;
  over: CourseId;
}

/** The switch's courses; none where the venue has one. */
export function courseSegments(venue: Venue): Segment<CourseId>[] {
  if (!hasCourses(venue)) return [];
  return (venue.courses ?? []).map((c) => ({ id: c.id, label: c.name }));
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
