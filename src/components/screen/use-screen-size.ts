import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { screenInsets, screenSize, type Insets, type ScreenSize } from '@/theme/screen-size';

export function useScreenInsets(): Insets {
  const { top, bottom } = useSafeAreaInsets();
  return useMemo(() => screenInsets({ top, bottom }), [top, bottom]);
}

export function useScreenSize(): ScreenSize {
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  return useMemo(
    () => screenSize({ width, height }, { top, bottom }),
    [width, height, top, bottom],
  );
}
