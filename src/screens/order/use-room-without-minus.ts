import { useEffect, useState } from 'react';

export function useRoomWithoutMinus(count: number, fadeMs: number): boolean {
  const [roomy, setRoomy] = useState(count === 0);
  const [prevCount, setPrevCount] = useState(count);
  if (count !== prevCount) {
    setPrevCount(count);
    if (count > 0 && roomy) setRoomy(false);
  }
  useEffect(() => {
    // Setting it while already roomy leaves an update behind that undoes the next setRoomy(false).
    if (count > 0 || roomy) return;
    const timer = setTimeout(() => setRoomy(true), fadeMs);
    return () => clearTimeout(timer);
  }, [count, fadeMs, roomy]);
  return roomy;
}
