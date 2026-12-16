import { router, useIsFocused, usePathname, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import type { GlideDirection, GlideScreen } from '@/components/motion';

export function useRoundCover(glide: GlideScreen) {
  const focused = useIsFocused();
  // From the tap on, so nothing starts in the frames before the page is there.
  const [opened, setOpened] = useState(false);
  const [wasFocused, setWasFocused] = useState(focused);
  if (wasFocused !== focused) {
    setWasFocused(focused);
    if (focused) setOpened(false);
  }
  const devRouteOnTop = usePathname().startsWith('/dev');
  const covered = opened || (!focused && !devRouteOnTop);

  const open = useCallback(
    (dir: GlideDirection, page: Href) =>
      glide.go(dir, () => {
        setOpened(true);
        router.push(page);
      }),
    [glide],
  );

  return { focused, covered, open };
}
