import { useMemo } from 'react';

import { haptics } from '@/components/motion';

export function revealHaptics() {
  let run = 0;
  return {
    start() {
      const mine = ++run;
      return {
        soft: () => {
          if (mine === run) haptics.soft();
        },
        success: () => {
          if (mine === run) haptics.success();
        },
      };
    },
    stop: () => {
      run++;
    },
  };
}

export const useRevealHaptics = () => useMemo(() => revealHaptics(), []);
