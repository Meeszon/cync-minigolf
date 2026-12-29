import { simulatedField } from '@/round/simulator/score-field';
import { generatedHistory } from '@/stats/fake-stats-service';

import type { FakeDataSet } from './types';
import { worstMenu } from './worst-menu';
import { WORST_HISTORY_NAMES, WORST_NAME } from './worst-names';
import { worstRound } from './worst-round';

const FIELD_TIMES = 40;

export const worst: FakeDataSet = {
  menu: worstMenu,
  yourName: WORST_NAME,
  round: worstRound,
  field(course, seed) {
    const { days, totals } = simulatedField(course, seed);
    return { days, totals: totals.map((t) => ({ ...t, players: t.players * FIELD_TIMES })) };
  },
  history: generatedHistory({
    names: WORST_HISTORY_NAMES,
    roundsWeekday: [110, 150],
    roundsWeekend: [170, 220],
    players: [
      [2, 1],
      [4, 3],
      [6, 4],
    ],
    open: [11, 22.5],
    vsPar: { mean: 42, spread: 22, best: -15, worst: 111 },
    harderPerCourse: 3,
    holesInOne: [
      [0, 60],
      [1, 30],
      [3, 10],
    ],
  }),
};
