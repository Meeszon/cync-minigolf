import { router, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { useDevPanelOnTop } from '@/dev/use-dev-panel-on-top';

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
  // DEV TOOL: the dev panel straight over the round is not a page of the app. A hole in one made
  // from it is not skipped: the turn is held at once, and the moment starts as the panel closes
  // (the dial lends its ball only on screen).
  const devPanelOnTop = useDevPanelOnTop();
  const covered = !focused && (groupOpen || !devPanelOnTop);

  const openGroup = useCallback(() => {
    setGroupOpen(true);
    glide.go(1, () => router.push('/group'));
  }, [glide]);

  return { focused, covered, openGroup };
}
