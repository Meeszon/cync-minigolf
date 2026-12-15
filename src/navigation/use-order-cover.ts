import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GlideScreen } from '@/components/motion';
import { motion } from '@/theme/motion';

import { openOrder, orderPage, useOrderPage } from './order-page';

/** Order has come all the way in; till then the screen under it keeps still, not re-rendering. */
const SETTLED_AFTER_MS = motion.glide.in;

/**
 * Opens Order over this screen, whose content glides out and back in as Order comes and goes.
 * `onStats`: this screen's way to Stats, for Order's Stats tab (none on Stats: Order just closes).
 */
export function useOrderCover(glide: GlideScreen, onStats?: () => void) {
  const navigation = useNavigation();
  const open = useOrderPage((s) => s.open);
  const covered = useSettled(open);
  const mine = useRef(false);
  const wasOpen = useRef(open);

  useEffect(() => {
    const closing = wasOpen.current && !open;
    wasOpen.current = open;
    if (!closing) return;
    const coveredByMe = mine.current;
    mine.current = false;
    // Stats glides in over the content, still out; it comes back as Stats goes.
    if (orderPage.getState().toStats && onStats && navigation.isFocused()) onStats();
    // Whatever happened underneath meanwhile, the content is put back for when this screen shows.
    else if (coveredByMe) glide.uncover(1);
  }, [open, glide, navigation, onStats]);

  const cover = useCallback(() => {
    if (mine.current) return;
    mine.current = true;
    glide.cover(-1);
    openOrder();
  }, [glide]);

  return { covered, open: cover };
}

/** True once `on` has held through the glide in; false at once when it goes. */
function useSettled(on: boolean): boolean {
  const [settled, setSettled] = useState(on);
  if (!on && settled) setSettled(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setSettled(true), SETTLED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [on]);
  return on && settled;
}
