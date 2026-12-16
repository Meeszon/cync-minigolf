import { useCallback, useEffect, useRef } from 'react';

import { roundStore } from '@/round/app-round';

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
