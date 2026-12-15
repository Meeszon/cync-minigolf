// Until the backend exists, the simulator is the round service, a fake runs the bar and the
// venue's history is generated (docs/DECISIONS.md, Data source).

import { createFakeOrderService } from '@/order/fake-order-service';
import { createSimulator, deskRoundFrom } from '@/round/simulator';
import { createFakeStatsService } from '@/stats/fake-stats-service';

import type { Backend } from './backend';
import { devControls } from './dev-controls';

export const fakeBackend: Backend = {
  roundService(setup) {
    const simulator = createSimulator({
      ...setup,
      // Read one by one: Expo inlines only literal `process.env.EXPO_PUBLIC_*` reads.
      deskRound: deskRoundFrom({
        joinCode: process.env.EXPO_PUBLIC_SIM_JOIN_CODE,
        speed: process.env.EXPO_PUBLIC_SIM_SPEED,
        seed: process.env.EXPO_PUBLIC_SIM_SEED,
      }),
    });
    devControls.simulator = simulator.controls;
    return simulator.service;
  },
  orderService(setup) {
    const bar = createFakeOrderService(setup);
    devControls.order = bar.controls;
    return bar.service;
  },
  statsService: createFakeStatsService,
};
