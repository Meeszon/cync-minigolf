import { useEffect, useState } from 'react';

/** Once true, stays true: a part is built the first time it is needed, then kept. */
export function useBuilt(needed: boolean): boolean {
  const [built, setBuilt] = useState(needed);
  if (needed && !built) setBuilt(true);
  return built || needed;
}

/** True once the page has come in, so its hidden parts are built after the glide, not before. */
export function useAfterOpening(ms: number): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return done;
}
