import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from './buttons/pressable-scale';
import { useRoundButtonLook } from './buttons/round-icon-button';

interface VenueBadgeProps {
  /** Leave out for a badge that only shows the brand. */
  onPress?: () => void;
  /** For VoiceOver, with `onPress`. */
  label?: string;
}

/** The venue's mark in a round header button's circle. */
export function VenueBadge({ onPress, label }: VenueBadgeProps) {
  const look = useRoundButtonLook();
  if (!onPress) {
    return (
      // Decorative: the title beside it already says where you are.
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={look}
      >
        <Mark />
      </View>
    );
  }
  return (
    <PressableScale
      press="round"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={look}
    >
      <Mark />
    </PressableScale>
  );
}

function Mark() {
  const theme = useTheme();
  const { box, paths } = theme.venue.brand.ball.seatMark;
  const wide = box.width / box.height > 1.2;
  const height = wide ? 16 : 20;
  const width = (height * box.width) / box.height;
  return (
    <Svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
      {paths.map((p, i) => (
        <Path
          key={i}
          d={p.d}
          fill={theme.colors.text}
          fillRule={p.evenOdd ? 'evenodd' : 'nonzero'}
        />
      ))}
    </Svg>
  );
}
