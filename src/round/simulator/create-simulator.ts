import { Simulator, type SimulatorOptions } from './simulator';
import { SimulatorControls } from './simulator-controls';
import { SimulatorRoundService } from './simulator-round-service';

export function createSimulator(options: SimulatorOptions = {}) {
  const simulator = new Simulator(options);
  return {
    service: new SimulatorRoundService(simulator),
    controls: new SimulatorControls(simulator),
  };
}
