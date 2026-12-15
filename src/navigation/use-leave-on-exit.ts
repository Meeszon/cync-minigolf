import { useCallback, useEffect, useRef } from 'react';

import { roundStore } from '@/round/app-round';

/** Marks the round to be left once this screen has unmounted, so it never shows empty on the way out. */
export function useLeaveOnExit(): () => void {
  const leaving = useRef(false);
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );
  return useCallback(() => {
    leaving.current = true;
  }, []);
}
