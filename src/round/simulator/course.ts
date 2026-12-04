import type { Course } from '@/domain';

/** Par per hole: 18 holes, pars 2 to 4, par 50 in all. */
const PARS = [2, 3, 2, 3, 4, 2, 3, 3, 2, 3, 2, 4, 3, 2, 3, 4, 2, 3] as const;

/** The made-up 18-hole course that stands in until the real course comes from the backend. */
export const simulatedCourse: Course = {
  holes: PARS.map((par, i) => ({ number: i + 1, par })),
};
