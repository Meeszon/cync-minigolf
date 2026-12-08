import { useCallback, useEffect, useRef } from 'react';

import type { GlideScreen } from '@/components/motion';

import { openOrder, useOrderPage } from './order-page';

/** Opens Order over this screen, whose content glides out and back in as Order comes and goes. */
export function useOrderCover(glide: GlideScreen) {
  const covered = useOrderPage((s) => s.open);
  const mine = useRef(false);

  // Whatever happened underneath meanwhile, the content is put back for when this screen shows.
  useEffect(() => {
    if (covered || !mine.current) return;
    mine.current = false;
    glide.uncover(1);
  }, [covered, glide]);

  const open = useCallback(() => {
    if (mine.current) return;
    mine.current = true;
    glide.cover(-1);
    openOrder();
  }, [glide]);

  return { covered, open };
}
