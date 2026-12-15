import { formatNumber } from '@/format';
import { holesOf, parOf } from '@/venue/course';
import type { CourseId, Venue, VenueCourse } from '@/venue/types';

export const protoCopy = {
  picker: 'Course',
  line: (holes: number, par: number) => `${formatNumber(holes)} holes · par ${formatNumber(par)}`,
  changeCourse: (course: string) => `Course: ${course}. Change course`,
  changeCourseShort: 'Change course',
};

export type Origin = 'title' | 'badge';

export interface CourseRow {
  id: CourseId;
  name: string;
  line: string;
  island: number;
  course: VenueCourse;
}

export function courseRows(venue: Venue): CourseRow[] {
  return (venue.courses ?? []).map((course) => ({
    id: course.id,
    name: course.name,
    line: protoCopy.line(holesOf(course), parOf(course)),
    island: course.island,
    course,
  }));
}

/** Where a picker opened from, in window points. */
export interface Anchor {
  origin: Origin;
  /** The trigger's centre x and its bottom edge. */
  x: number;
  bottom: number;
}

/** What every variant gets from the harness. */
export interface VariantProps {
  open: boolean;
  anchor: Anchor;
  courses: readonly CourseRow[];
  current: CourseId;
  onPick: (course: CourseId) => void;
  onClose: () => void;
}
