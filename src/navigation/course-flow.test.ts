import { venues } from '@/venue/venues';

import {
  afterCourseRoute,
  firstPickRoute,
  inNextRoundSetup,
  joinedVenue,
  nextRoundRoute,
  pickBallBack,
  resumedRoutes,
} from './course-flow';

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

describe('after a join', () => {
  it("follows the round's venue, not the one the phone wore", () => {
    expect(firstPickRoute(joinedVenue({ venue: 'tapins' }, 'par'))).toBe('/pick-ball');
    expect(firstPickRoute(joinedVenue({ venue: 'sandvalley' }, 'par'))).toBe('/pick-ball');
    expect(firstPickRoute(joinedVenue({ venue: 'par' }, 'tapins'))).toBe('/pick-course');
    expect(firstPickRoute(joinedVenue({ venue: 'par' }, 'par'))).toBe('/pick-course');
  });
});

describe('a resumed round', () => {
  const none = { coursePicked: false, ballClaimed: false, ballNamed: false, enteredRound: false };
  const ballsOverCourse = ['/pick-course', '/pick-ball'];

  it('lands on the first step not yet done, with the earlier steps under it', () => {
    expect(resumedRoutes(venues.par, none)).toEqual(['/pick-course']);
    expect(resumedRoutes(venues.par, { ...none, coursePicked: true })).toEqual(ballsOverCourse);
    expect(resumedRoutes(venues.par, { ...none, ballClaimed: true })).toEqual(ballsOverCourse);
    expect(
      resumedRoutes(venues.par, {
        coursePicked: true,
        ballClaimed: true,
        ballNamed: true,
        enteredRound: true,
      }),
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

describe('the next round on a day pass', () => {
  it('keeps the seat: Pick your course where there are courses, else the round', () => {
    expect(nextRoundRoute(venues.par)).toBe('/pick-course');
    expect(nextRoundRoute(venues.cync)).toBe('/round');
    expect(afterCourseRoute(true)).toBe('/round');
    expect(afterCourseRoute(false)).toBe('/pick-ball');
  });

  it('a seated phone that has not gone on to the round is in the next round setup', () => {
    expect(inNextRoundSetup(true, false)).toBe(true);
    expect(inNextRoundSetup(true, true)).toBe(false);
    expect(inNextRoundSetup(false, false)).toBe(false);
  });

  it('a relaunch before Play lands on Pick your course alone', () => {
    const seated = { coursePicked: false, ballClaimed: true, ballNamed: true, enteredRound: false };
    expect(resumedRoutes(venues.par, seated)).toEqual(['/pick-course']);
  });
});
