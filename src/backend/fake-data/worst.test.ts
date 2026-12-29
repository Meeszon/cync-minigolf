import { cleanName, gameState, nameProblem } from '@/domain';
import { autoplayScript, simulatedRound } from '@/round/simulator/autoplay';

import { WORST_GROUP, WORST_HISTORY_NAMES, WORST_NAME } from './worst-names';
import { worstRound } from './worst-round';

const STROKE_CAP = 15;

it('uses only names the app lets a guest type, none twice in a round', () => {
  for (const name of [WORST_NAME, ...WORST_GROUP, ...WORST_HISTORY_NAMES]) {
    expect([cleanName(name), nameProblem(name)]).toEqual([name, null]);
  }
  expect(new Set([WORST_NAME, ...WORST_GROUP]).size).toBe(worstRound.ballCount);
});

it('plays a round with a tie for first, holes in one and three-digit totals', () => {
  const round = simulatedRound(7, worstRound.ballCount, worstRound.holes);
  const { steps } = autoplayScript({ seed: 7, round, strokeCap: STROKE_CAP, plan: worstRound });
  const events = steps.flatMap((step) => (step.kind === 'event' ? [step.event] : []));
  const game = gameState(
    round,
    events.map((event, i) => ({ ...event, seq: i + 1 })),
    { strokeCap: STROKE_CAP },
  );
  expect(game.status).toBe('ended');
  expect(game.ranking.map(({ rank }) => rank)).toEqual([1, 1, 3, 4, 5, 6]);
  expect(game.holesInOne).toHaveLength(2);
  expect(game.ranking.filter(({ total }) => total > 99)).toHaveLength(2);
});
