import { Simulator, type SimulatorOptions } from './simulator';
import { SimulatorControls } from './simulator-controls';
import { SimulatorRoundService, type SimulatedLink } from './simulator-round-service';

export function createSimulator(
  options: SimulatorOptions & Pick<SimulatedLink, 'network' | 'field'> = {},
) {
  const simulator = new Simulator(options);
  return {
    service: new SimulatorRoundService(simulator, {
      network: options.network,
      field: options.field,
      scheduler: options.scheduler,
    }),
    controls: new SimulatorControls(simulator),
  };
}
