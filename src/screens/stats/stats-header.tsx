import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { VenueBadge } from '@/components/venue-badge';
import { useTheme } from '@/theme/theme-provider';

import { statsCopy } from './stats-copy';
import { statsLayout } from './stats-layout';

interface StatsHeaderProps {
  scrollY: SharedValue<number>;
  onHelp: () => void;
}

// OPEN: Stats header buttons
/** Scrolls away with the content, fading under the status bar. */
export function StatsHeader({ scrollY, onHelp }: StatsHeaderProps) {
  const copy = useCopy();
  const theme = useTheme();
  const headerBottom = useHeaderBottom();
  const top = headerBottom - theme.layout.iconButtonSize;
  const middle = top + theme.layout.iconButtonSize / 2;
  const gone = statsLayout.headerGone;
  const follow = useAnimatedStyle(() => {
    const y = Math.min(gone, scrollY.get());
    return {
      opacity: Math.min(1, Math.max(0, (middle - y) / top)),
      transform: [{ translateY: -y }],
    };
  });
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.layer, follow]}>
      <ScreenHeader
        left={<VenueBadge />}
        title={statsCopy.title}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 3,
  },
});
