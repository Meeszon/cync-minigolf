import { courseOf, hasCourses, holesOf, parOf } from '@/venue/course';
import type { CourseId, Venue } from '@/venue/types';

import { statsCopy } from './stats-copy';

/** A course picked on Stats, and the default it was picked over. */
export interface CoursePick {
  course: CourseId;
  over: CourseId;
}

/** A row in the course menu. */
export interface CourseChoice {
  id: CourseId;
  name: string;
  line: string;
  /** What VoiceOver reads for the row. */
  said: string;
}

/** The courses to pick from; none where the venue has one. */
export function courseChoices(venue: Venue): CourseChoice[] {
  if (!hasCourses(venue)) return [];
  return (venue.courses ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    line: statsCopy.courseLine(holesOf(c), parOf(c)),
    said: statsCopy.courseSaid(c.name, holesOf(c), parOf(c)),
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

/** What opens the course menu: the header's title or its left button. */
export type PickerFrom = 'title' | 'button';

interface PickerRoom {
  screen: number;
  inset: number;
  /** The header's round buttons. */
  button: number;
  headerBottom: number;
  /** How far the header has scrolled away. */
  scrolled: number;
  width: number;
  gap: number;
}

/** The menu's place: under what opened it, growing from right below its centre. */
export function pickerPlace(from: PickerFrom, room: PickerRoom) {
  const { screen, inset, width } = room;
  const x = from === 'title' ? screen / 2 : inset + room.button / 2;
  // Too narrow for it: the leading edge wins.
  const left =
    from === 'button' ? inset : Math.max(inset, Math.min(x - width / 2, screen - inset - width));
  return { top: room.headerBottom - room.scrolled + room.gap, left, originX: x - left };
}
