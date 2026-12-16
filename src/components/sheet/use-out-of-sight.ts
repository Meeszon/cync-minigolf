import { useEffect, useState } from 'react';

// Longer than the leaving motion, so nothing changes in its last frames.
const SPARE = 60;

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
