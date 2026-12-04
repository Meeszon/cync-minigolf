import type { ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import type { GlideDirection } from './glide';
import { useGlideSwap } from './use-glide-swap';

interface GlideSwapViewProps extends ViewProps {
  visible: boolean;
  dir: GlideDirection;
  /** Share of the distances: 1 for content, 0.5 for titles. */
  k?: number;
  /** When it comes in, in ms: staggers a list in. */
  inDelay?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** A view that swaps in place with `useGlideSwap`: one per item when a list comes in staggered. */
export function GlideSwapView({
  visible,
  dir,
  k,
  inDelay,
  style,
  children,
  ...props
}: GlideSwapViewProps) {
  const swap = useGlideSwap(visible, dir, { k, inDelay });
  return (
    <Animated.View {...props} style={[style, swap]}>
      {children}
    </Animated.View>
  );
}
