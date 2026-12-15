import { venues } from '@/venue/venues';

import { firstPickRoute, pickBallBack } from './course-flow';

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
