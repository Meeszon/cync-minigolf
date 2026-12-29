import { daysBefore } from '@/stats/period';

import type { FakeDataSet } from './types';

const HOUR_MS = 60 * 60 * 1000;

const firstHoleOverTwo = (pars: readonly number[]) => pars.findIndex((par) => par > 2);

export const one: FakeDataSet = {
  menu: [
    {
      id: 'drinks',
      name: 'Drinks',
      items: [
        {
          id: 'cola',
          name: 'Coca-Cola',
          description: 'Bottle, 12 oz',
          price: 100,
          picture: 'cola',
          freeWithCoupon: true,
        },
      ],
    },
  ],
  round: {
    ballCount: 2,
    holes: 9,
    seats: [
      { name: null, joined: false },
      { name: 'Jo', joined: true },
    ],
    strokes(pars) {
      const ace = firstHoleOverTwo(pars);
      const last = pars.length - 1;
      return [
        pars.map((par, i) => (i === ace ? 1 : i === last ? par + pars[ace] : par)),
        pars.map((par, i) => (i === ace ? par - 1 : par)),
      ];
    },
  },
  field: (course) => ({
    days: 30,
    totals: [{ strokes: course.holes.reduce((sum, hole) => sum + hole.par, 0), players: 1 }],
  }),
  history: (venueId, courses, now) =>
    (courses.length ? courses : [undefined]).map((courseId) => ({
      id: `${venueId}/${courseId ?? ''}#0`,
      endedAt: Math.max(daysBefore(now, 0), now - HOUR_MS),
      ...(courseId !== undefined && { courseId }),
      players: [
        { name: 'Jo', color: 'Blue', vsPar: 0, holesInOne: 1 },
        { name: 'Kai', color: 'Red', vsPar: 2, holesInOne: 0 },
      ],
    })),
};
