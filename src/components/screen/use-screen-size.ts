import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { screenInsets, screenSize, type Insets, type ScreenSize } from '@/theme/screen-size';

/** The safe area with its floor: use it in place of `useSafeAreaInsets`. */
export function useScreenInsets(): Insets {
  const { top, bottom } = useSafeAreaInsets();
  return useMemo(() => screenInsets({ top, bottom }), [top, bottom]);
}

/** This screen against the mini: its insets, the extra room and the scale (`theme/screen-size`). */
export function useScreenSize(): ScreenSize {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  return useMemo(
    () => screenSize({ width, height }, { top, bottom }),
    [width, height, top, bottom],
  );
}
