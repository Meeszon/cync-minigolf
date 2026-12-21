import { venues } from '@/venue/venues';

import { firstPickRoute, pickBallBack, resumedRoutes } from './course-flow';

describe('the pick steps', () => {
  it('PAR picks a course before the balls; Back from the balls goes back to it', () => {
    expect(firstPickRoute(venues.par)).toBe('/pick-course');
    expect(pickBallBack(venues.par)).toBe('course');
  });

  it.each(['cync', 'tapins'] as const)('%s goes straight to the balls; Back leaves', (id) => {
    expect(firstPickRoute(venues[id])).toBe('/pick-ball');
    expect(pickBallBack(venues[id])).toBe('leave');
  });
});

describe('a resumed round', () => {
  const none = { coursePicked: false, ballClaimed: false, enteredRound: false };
  const ballsOverCourse = ['/pick-course', '/pick-ball'];

  it('lands on the first step not yet done, with the earlier steps under it', () => {
    expect(resumedRoutes(venues.par, none)).toEqual(['/pick-course']);
    expect(resumedRoutes(venues.par, { ...none, coursePicked: true })).toEqual(ballsOverCourse);
    expect(resumedRoutes(venues.par, { ...none, ballClaimed: true })).toEqual(ballsOverCourse);
    expect(
      resumedRoutes(venues.par, { coursePicked: true, ballClaimed: true, enteredRound: true }),
    ).toEqual([...ballsOverCourse, '/round']);
  });

  it('starts on the balls where there is no course to pick', () => {
    expect(resumedRoutes(venues.cync, { ...none, coursePicked: true })).toEqual(['/pick-ball']);
    expect(resumedRoutes(venues.cync, { ...none, enteredRound: true })).toEqual([
      '/pick-ball',
      '/round',
    ]);
  });
});
