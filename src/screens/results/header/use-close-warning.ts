import { useCallback, useEffect, useRef, useState } from 'react';

import { RESULTS } from '../results-layout';

/** × asks first; going on lets the sheet start down before the screen glides away. */
export function useCloseWarning(onClose: () => void) {
  const [asking, setAsking] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(leaveTimer.current ?? undefined), []);
  const askToClose = useCallback(() => setAsking(true), []);
  const stay = useCallback(() => setAsking(false), []);
  const closeResults = useCallback(() => {
    if (leaveTimer.current) return;
    setAsking(false);
    leaveTimer.current = setTimeout(() => {
      leaveTimer.current = null;
      onClose();
    }, RESULTS.closeSheet.leaveAfter);
  }, [onClose]);
  return { asking, askToClose, stay, closeResults };
}
