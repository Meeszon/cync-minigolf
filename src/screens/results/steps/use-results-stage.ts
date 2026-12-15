import { useCallback, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHeaderBottom } from '@/components/screen/screen-header';
import { useTheme } from '@/theme/theme-provider';

import { stageHeightIn } from '../results-layout';

/** The room the step cards have; `height` is worked out until `stage` is measured. */
export function useResultsStage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const [stage, setStage] = useState<{ width: number; height: number } | null>(null);

  const onStageLayout = useCallback((e: LayoutChangeEvent) => {
    const width = Math.round(e.nativeEvent.layout.width);
    const height = Math.round(e.nativeEvent.layout.height);
    setStage((s) => (s && s.width === width && s.height === height ? s : { width, height }));
  }, []);

  const height =
    stage?.height ??
    stageHeightIn(window.height - headerBottom - insets.bottom, theme.layout.buttonHeight);
  return { stage, height, onStageLayout };
}
