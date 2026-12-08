import { useSyncExternalStore } from 'react';

import { simulatorControls } from '@/round/app-round';

/** The simulated round's status; null with none. */
export function useSimulator() {
  return useSyncExternalStore(simulatorControls.subscribeStatus, simulatorControls.getStatus);
}
