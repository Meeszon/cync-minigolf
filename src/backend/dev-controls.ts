import type { FakeOrderControls } from '@/order/fake-order-service';
import type { SimulatorControls } from '@/round/simulator';

import type { FakeNetwork } from './fake-network';

/** Filled by the fake backend as it makes its services; only the dev tools (src/dev) read it. */
export const devControls: {
  simulator?: SimulatorControls;
  order?: FakeOrderControls;
  network?: FakeNetwork;
} = {};
