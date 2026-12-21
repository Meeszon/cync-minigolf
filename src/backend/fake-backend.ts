import { createFakeOrderService } from '@/order/fake-order-service';
import { createSimulator, deskRoundFrom } from '@/round/simulator';
import { createFakeStatsService } from '@/stats/fake-stats-service';

import type { Backend } from './backend';
import { followBrowserOnline } from './browser-online';
import { devControls } from './dev-controls';
import { createFakeNetwork } from './fake-network';

const network = createFakeNetwork();
followBrowserOnline((online) => network.setState({ online }));
devControls.network = network;

export const fakeBackend: Backend = {
  roundService(setup) {
    const simulator = createSimulator({
      ...setup,
      network,
      // Read one by one: Expo inlines only literal `process.env.EXPO_PUBLIC_*` reads.
      deskRound: deskRoundFrom({
        joinCode: process.env.EXPO_PUBLIC_SIM_JOIN_CODE,
        speed: process.env.EXPO_PUBLIC_SIM_SPEED,
        seed: process.env.EXPO_PUBLIC_SIM_SEED,
      }),
      demo: process.env.EXPO_PUBLIC_DEMO === '1',
    });
    devControls.simulator = simulator.controls;
    return simulator.service;
  },
  orderService(setup) {
    const bar = createFakeOrderService({ ...setup, network });
    devControls.order = bar.controls;
    return bar.service;
  },
  statsService: (setup) => createFakeStatsService({ ...setup, network }),
};
