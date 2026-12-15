import type { FakeNetwork } from '@/backend/fake-network';

import { Simulator, type SimulatorOptions } from './simulator';
import { SimulatorControls } from './simulator-controls';
import { SimulatorRoundService } from './simulator-round-service';

export function createSimulator(options: SimulatorOptions & { network?: FakeNetwork } = {}) {
  const simulator = new Simulator(options);
  return {
    service: new SimulatorRoundService(simulator, {
      network: options.network,
      scheduler: options.scheduler,
    }),
    controls: new SimulatorControls(simulator),
  };
}
