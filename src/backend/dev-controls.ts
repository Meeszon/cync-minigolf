import type { FakeOrderControls } from '@/order/fake-order-service';
import type { SimulatorControls } from '@/round/simulator';

import type { FakeData } from './fake-data';
import type { FakeNetwork } from './fake-network';

export const devControls: {
  simulator?: SimulatorControls;
  order?: FakeOrderControls;
  network?: FakeNetwork;
  data?: FakeData;
} = {};
