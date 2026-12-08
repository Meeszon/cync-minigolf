import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { useRoundButtonLook } from './buttons/round-icon-button';

/** The venue's mark in a round header button's circle; it shows the brand and does nothing. */
export function VenueBadge() {
  const theme = useTheme();
  const look = useRoundButtonLook();
  const { box, paths } = theme.venue.brand.ball.seatMark;
  const wide = box.width / box.height > 1.2;
  const height = wide ? 16 : 20;
  const width = (height * box.width) / box.height;
  return (
    // Decorative: the title beside it already says where you are.
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={look}
    >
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
    </View>
  );
}
