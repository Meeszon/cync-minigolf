import { fieldSize } from '@/domain';

import { courseFor } from './course';
import { simulatedField } from './score-field';

describe('the simulated score field', () => {
  it('is the same for the same round, and holds players', () => {
    const course = courseFor(18);
    expect(simulatedField(course, 7)).toEqual(simulatedField(course, 7));
    expect(fieldSize(simulatedField(course, 7))).toBeGreaterThan(0);
  });
});
