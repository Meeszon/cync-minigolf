import { useEffect, useState } from 'react';

/** Longer than the leaving motion, so nothing changes in its last frames. */
const SPARE = 60;

/**
 * `away` once something closed has had `ms` to leave. `visit` goes up then too: key the content with
 * it, and it stays as it was until it is gone and starts afresh after.
 */
export function useOutOfSight(open: boolean, ms: number) {
  const [away, setAway] = useState(!open);
  const [visit, setVisit] = useState(0);
  if (open && away) setAway(false);

  useEffect(() => {
    if (open || away) return;
    const gone = setTimeout(() => {
      setAway(true);
      setVisit((n) => n + 1);
    }, ms + SPARE);
    return () => clearTimeout(gone);
  }, [away, ms, open]);

  return { away, visit };
}
