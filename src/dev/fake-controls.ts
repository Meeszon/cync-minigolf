// The stores make the services, and the fake backend registers its controls as it does.
import '@/order/app-order';

import { devControls } from '@/backend/dev-controls';
import type { FakeNetwork } from '@/backend/fake-network';
import type { FakeOrderControls } from '@/order/fake-order-service';
import type { SimulatorControls } from '@/round/simulator';

export const simulatorControls = devControls.simulator ?? missing<SimulatorControls>();
export const orderControls = devControls.order ?? missing<FakeOrderControls>();
export const networkControls = devControls.network ?? missing<FakeNetwork>();

function missing<T extends object>(): T {
  return new Proxy({} as T, {
    get() {
      throw new Error('The dev tools need the fake backend (EXPO_PUBLIC_BACKEND unset or "fake").');
    },
  });
}
