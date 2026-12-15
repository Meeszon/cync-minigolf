import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { useRoundButtonLook } from './buttons/round-icon-button';

/** The venue's mark in a round header button's circle. */
export function VenueBadge() {
  const look = useRoundButtonLook();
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
