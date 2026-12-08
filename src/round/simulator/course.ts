import type { Course } from '@/domain';

export type HoleCount = 9 | 18;

const PARS: Record<HoleCount, readonly number[]> = {
  9: [2, 3, 2, 4, 3, 2, 3, 2, 3],
  18: [2, 3, 2, 3, 4, 2, 3, 3, 2, 3, 2, 4, 3, 2, 3, 4, 2, 3],
};

const courseOf = (holes: HoleCount): Course => ({
  holes: PARS[holes].map((par, i) => ({ number: i + 1, par })),
});

const COURSES: Record<HoleCount, Course> = { 9: courseOf(9), 18: courseOf(18) };

/** Stands in until the real course comes from the backend. */
export const simulatedCourse: Course = COURSES[18];

export function courseFor(holes: HoleCount): Course {
  return COURSES[holes];
}
