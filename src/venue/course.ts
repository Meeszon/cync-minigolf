import type { Course, Round } from '@/domain';

import type { CourseId, Venue, VenueCourse } from './types';

export function hasCourses(venue: Venue): boolean {
  return (venue.courses?.length ?? 0) > 1;
}

export function courseOf(venue: Venue, id: CourseId | null): VenueCourse | null {
  const courses = venue.courses ?? [];
  return courses.find((c) => c.id === id) ?? courses[0] ?? null;
}

export const holesOf = (course: VenueCourse) => course.pars.length;
export const parOf = (course: VenueCourse) => course.pars.reduce((sum, par) => sum + par, 0);

export function roundCourses(venue: Venue): Course[] {
  if (!hasCourses(venue)) return [];
  return (venue.courses ?? []).map(({ id, pars }) => ({
    id,
    holes: pars.map((par, i) => ({ number: i + 1, par })),
  }));
}

export function groundCourse(round: Round | null, picked: CourseId | null): CourseId | null {
  return round?.course.id ?? picked;
}

export function withCourse(venue: Venue, id: CourseId | null): Venue {
  const course = courseOf(venue, id);
  if (!course) return venue;
  const { colors, gradients } = course;
  if (venue.brand.colors === colors && venue.brand.gradients === gradients) return venue;
  return { ...venue, brand: { ...venue.brand, colors, gradients } };
}
