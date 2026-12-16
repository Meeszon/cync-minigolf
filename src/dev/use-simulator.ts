import { useSyncExternalStore } from 'react';

import { simulatorControls } from './fake-controls';

export function useSimulator() {
  return useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
}
