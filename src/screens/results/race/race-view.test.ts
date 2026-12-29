import { RACE } from './race-plan';
import { gridStep } from './race-view';

describe('the race’s grid', () => {
  it('keeps its lines a label apart on the shortest plot, however wide the scores run', () => {
    const labelHeight = 16;
    for (let span = 4; span <= 270; span++) {
      const step = gridStep(span);
      const widest = span + 2 * (step - 1);
      expect((RACE.minPlot * step) / widest).toBeGreaterThanOrEqual(labelHeight);
    }
  });
});
