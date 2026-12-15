import { useCallback, useRef, type ComponentRef, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { maskGradient, paintMask } from '@/components/css-mask';
import type { Edges } from '@/components/edge-fade';
import { SEGMENTS } from '@/components/segmented-tabs';

import { menuMaskStops } from './fade-stops';
import { menuLayout } from './order-menu-layout';

// The window under the tabs starts this far up their fade, so no hairline shows at the seam.
const SEAM = 1;

interface MenuMaskProps {
  /** On the screen. */
  edges: Edges;
  scrollY: SharedValue<number>;
  /** In the content, as the tabs stand. */
  tabsTop: SharedValue<number>;
  /** How much of the fade under the tabs shows, 0 to 1. */
  strength: SharedValue<number>;
  children: ReactNode;
}

/** The native mask as one CSS gradient down the content, redrawn as the scroll and tabs move. */
export function MenuMask({ edges, scrollY, tabsTop, strength, children }: MenuMaskProps) {
  const { height } = useWindowDimensions();
  const node = useRef<ComponentRef<typeof View>>(null);
  const { topGone, topFull, bottomGone, bottomFull } = edges;
  const paint = useCallback(
    (y: number, top: number, shows: number) => {
      const stops = menuMaskStops({
        edges: { topGone, topFull, bottomGone, bottomFull },
        height,
        scrollY: y,
        tabsTop: top,
        strength: shows,
        aboveTabs: menuLayout.sticky.aboveTabs,
        tabs: SEGMENTS.height,
        fade: menuLayout.sticky.fade,
        seam: SEAM,
      });
      paintMask(node.current, [{ image: maskGradient(180, stops) }]);
    },
    [height, topGone, topFull, bottomGone, bottomFull],
  );
  useAnimatedReaction(
    () => [scrollY.get(), tabsTop.get(), strength.get()] as const,
    ([y, top, shows]) => scheduleOnRN(paint, y, top, shows),
    [paint],
  );
  return <View ref={node}>{children}</View>;
}
