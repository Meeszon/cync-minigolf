import { useEffect, useState } from 'react';

export function useBuilt(needed: boolean): boolean {
  const [built, setBuilt] = useState(needed);
  if (needed && !built) setBuilt(true);
  return built || needed;
}

export function useAfterOpening(ms: number): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return done;
}
