import type { Course } from '@/domain';

const PARS = [2, 3, 2, 3, 4, 2, 3, 3, 2, 3, 2, 4, 3, 2, 3, 4, 2, 3] as const;

/** Stands in until the real course comes from the backend. */
export const simulatedCourse: Course = {
  holes: PARS.map((par, i) => ({ number: i + 1, par })),
};
