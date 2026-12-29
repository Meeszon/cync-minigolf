import type { RoundPlan } from '@/round/simulator/round-plan';

import { WORST_GROUP } from './worst-names';

const NEAR_THE_CAP = [15, 15, 13, 15, 15, 11];
const twosWithAceOn = (ace: number) => (_par: number, i: number) => (i === ace ? 1 : 2);

const [vietnamese, arabic, chinese, cyrillic, short] = WORST_GROUP;

export const worstRound: RoundPlan = {
  ballCount: 6,
  holes: 18,
  seats: [
    { name: null, joined: false },
    { name: vietnamese, joined: true },
    { name: arabic, joined: true },
    { name: chinese, joined: true },
    { name: cyrillic, joined: false },
    { name: short, joined: false },
  ],
  strokes: (pars) => [
    pars.map((_, i) => NEAR_THE_CAP[i % NEAR_THE_CAP.length]),
    pars.map(twosWithAceOn(1)),
    pars.map(twosWithAceOn(4)),
    pars.map((par) => par + 3),
    [...pars],
    pars.map((par, i) => par + (i % 2)),
  ],
};
