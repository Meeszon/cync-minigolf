import { useEffect, type RefObject } from 'react';
import type { HostInstance } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { sheetLayout } from './sheet-layout';

interface BrowserDrag {
  heldByList: SharedValue<boolean>;
  dragged: SharedValue<boolean>;
}

export function useBrowserDrag(
  card: RefObject<HostInstance | null>,
  { heldByList, dragged }: BrowserDrag,
) {
  useEffect(() => {
    const node = card.current as unknown as HTMLElement | null;
    if (!node) return;
    let startY = 0;
    let taken = false;
    let scrolls = false;

    const onPointerDown = () => dragged.set(false);
    const onTouchStart = (event: TouchEvent) => {
      startY = event.touches[0].clientY;
      taken = false;
      scrolls = heldByList.get();
    };
    // The browser would scroll the page or the list and cancel the drag; touch-action can't say "only downward".
    const onTouchMove = (event: TouchEvent) => {
      if (scrolls || !event.cancelable) return;
      const down = event.touches[0].clientY - startY;
      if (down > sheetLayout.drag.slop) taken = true;
      if (taken || down > 0) event.preventDefault();
    };
    // A mouse let go after a drag still clicks the button it started on. Keyboard clicks have detail 0.
    const onClick = (event: MouseEvent) => {
      if (!dragged.get() || event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
    };

    node.addEventListener('pointerdown', onPointerDown, true);
    node.addEventListener('touchstart', onTouchStart, { passive: true });
    node.addEventListener('touchmove', onTouchMove, { passive: false });
    node.addEventListener('click', onClick, true);
    return () => {
      node.removeEventListener('pointerdown', onPointerDown, true);
      node.removeEventListener('touchstart', onTouchStart);
      node.removeEventListener('touchmove', onTouchMove);
      node.removeEventListener('click', onClick, true);
    };
  }, [card, dragged, heldByList]);
}
