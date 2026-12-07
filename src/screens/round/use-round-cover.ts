import { router, useIsFocused, usePathname } from 'expo-router';
import { useCallback, useState } from 'react';

import type { GlideScreen } from '@/components/motion';

/**
 * Whether a page is over the round, and the Your group button that pushes one. Your group during
 * the round (docs/screens/group-in-round.md) is a page pushed over this screen with the Glide: the
 * round goes on underneath, and its × and Back to the round glide back here.
 */
export function useRoundCover(glide: GlideScreen) {
  const focused = useIsFocused();
  // Your group is open over the round (from its button until the round is on screen again).
  const [groupOpen, setGroupOpen] = useState(false);
  const [wasFocused, setWasFocused] = useState(focused);
  if (wasFocused !== focused) {
    setWasFocused(focused);
    if (focused) setGroupOpen(false);
  }
  // Routes under /dev (the dev panel) are tools, not pages of the app: a hole in one made from one
  // is not skipped; the turn is held at once and the moment starts as it closes.
  const devRouteOnTop = usePathname().startsWith('/dev');
  const covered = !focused && (groupOpen || !devRouteOnTop);

  const openGroup = useCallback(() => {
    setGroupOpen(true);
    glide.go(1, () => router.push('/group'));
  }, [glide]);

  return { focused, covered, openGroup };
}
