import type { CourseId, Venue, VenueCourse } from './types';

export function hasCourses(venue: Venue): boolean {
  return (venue.courses?.length ?? 0) > 1;
}

/** The picked course, or the venue's first while none (or an unknown one) is picked. */
export function courseOf(venue: Venue, id: CourseId | null): VenueCourse | null {
  const courses = venue.courses ?? [];
  return courses.find((c) => c.id === id) ?? courses[0] ?? null;
}

/** The venue in the course's colours, so every screen's ground, sheets and buttons follow it. */
export function withCourse(venue: Venue, id: CourseId | null): Venue {
  const course = courseOf(venue, id);
  if (!course) return venue;
  const { colors, gradients } = course;
  if (venue.brand.colors === colors && venue.brand.gradients === gradients) return venue;
  return { ...venue, brand: { ...venue.brand, colors, gradients } };
}
