import { createFakeOrderService } from '@/order/fake-order-service';
import { createSimulator, deskRoundFrom } from '@/round/simulator';
import { createFakeStatsService } from '@/stats/fake-stats-service';

import type { Backend } from './backend';
import { followBrowserOnline } from './browser-online';
import { devControls } from './dev-controls';
import { createFakeData } from './fake-data';
import { createFakeNetwork } from './fake-network';

const network = createFakeNetwork();
followBrowserOnline((online) => network.setState({ online }));
devControls.network = network;

const data = createFakeData(process.env.EXPO_PUBLIC_FAKE_DATA);
devControls.data = data;

export const fakeBackend: Backend = {
  roundService(setup) {
    const simulator = createSimulator({
      ...setup,
      network,
      plan: () => data.current().round,
      planReady: data.keepIn(setup.storage),
      field: (course, seed) => data.current().field(course, seed),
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
    const bar = createFakeOrderService({
      ...setup,
      network,
      menu: () => data.settled().then(({ menu }) => menu),
    });
    devControls.order = bar.controls;
    return bar.service;
  },
  statsService: (setup) =>
    createFakeStatsService({
      ...setup,
      network,
      history: (...of) => data.settled().then(({ history }) => history(...of)),
    }),
};
