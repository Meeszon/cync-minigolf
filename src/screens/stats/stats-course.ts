import { t } from '@/copy';
import { courseOf, hasCourses, holesOf, parOf } from '@/venue/course';
import type { CourseId, Venue } from '@/venue/types';

export interface CoursePick {
  course: CourseId;
  over: CourseId;
}

export interface CourseChoice {
  id: CourseId;
  name: string;
  line: string;
  said: string;
}

export function courseChoices(venue: Venue): CourseChoice[] {
  if (!hasCourses(venue)) return [];
  return (venue.courses ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    line: t().stats.courseLine(holesOf(c), parOf(c)),
    said: t().stats.courseSaid(c.name, holesOf(c), parOf(c)),
  }));
}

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

export type PickerFrom = 'title' | 'button';

interface PickerRoom {
  screen: number;
  inset: number;
  button: number;
  headerBottom: number;
  scrolled: number;
  width: number;
  gap: number;
}

export function pickerPlace(from: PickerFrom, room: PickerRoom) {
  const { screen, inset, width } = room;
  const x = from === 'title' ? screen / 2 : inset + room.button / 2;
  const left =
    from === 'button' ? inset : Math.max(inset, Math.min(x - width / 2, screen - inset - width));
  return { top: room.headerBottom - room.scrolled + room.gap, left, originX: x - left };
}
