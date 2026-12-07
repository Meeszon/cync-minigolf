import { router, useIsFocused, usePathname } from 'expo-router';
import { useCallback, useState } from 'react';

import type { GlideScreen } from '@/components/motion';

/** Whether a page (Your group) is over the round, and the button that pushes it. */
export function useRoundCover(glide: GlideScreen) {
  const focused = useIsFocused();
  const [groupOpen, setGroupOpen] = useState(false);
  const [wasFocused, setWasFocused] = useState(focused);
  if (wasFocused !== focused) {
    setWasFocused(focused);
    if (focused) setGroupOpen(false);
  }
  // A hole in one made from the dev panel isn't skipped: its moment starts as the panel closes.
  const devRouteOnTop = usePathname().startsWith('/dev');
  const covered = !focused && (groupOpen || !devRouteOnTop);

  const openGroup = useCallback(() => {
    setGroupOpen(true);
    glide.go(1, () => router.push('/group'));
  }, [glide]);

  return { focused, covered, openGroup };
}
