import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

/**
 * A CSS dashed border as the walkthrough draws it (Blink: for a line under 3 px, dashes 3× its
 * width and gaps 2×).
 */
function cssDashes(width: number): [number, number] {
  return width >= 3 ? [2 * width, width] : [3 * width, 2 * width];
}

interface DialCircleProps {
  /** The dial's centre and radius (its outer edge, like the CSS border box), in points. */
  cx: number;
  cy: number;
  radius: number;
  /** Leave out the part within this distance of its top point (round the tee). 0: none. */
  gap?: number;
}

/**
 * The dashed line the balls roll along: a circle whose centre sits far below the screen, so only
 * its top arc shows. Before the round starts it stays clear of the tee circle. Still: it never
 * redraws while the round plays.
 */
export const DialCircle = memo(function DialCircle({ cx, cy, radius, gap = 0 }: DialCircleProps) {
  const theme = useTheme();
  const width = theme.round.dialLineWidth;
  // The stroke's middle, inside the border box like a CSS border.
  const r = radius - width / 2;
  const size = 2 * radius;
  const dashes = cssDashes(width);
  // The arc from the gap's right end all the way round to its left end.
  const half = gap > 0 ? 2 * Math.asin(Math.min(1, gap / (2 * radius))) : 0;
  const point = (a: number) => [radius + r * Math.sin(a), radius - r * Math.cos(a)];
  const [x1, y1] = point(half);
  const [x2, y2] = point(2 * Math.PI - half);
  return (
    <View
      pointerEvents="none"
      style={[styles.box, { left: cx - radius, top: cy - radius, width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
        {gap > 0 ? (
          <Path
            d={`M${x1} ${y1} A${r} ${r} 0 1 1 ${x2} ${y2}`}
            stroke={theme.colors.dialLine}
            strokeWidth={width}
            strokeDasharray={dashes}
          />
        ) : (
          <Circle
            cx={radius}
            cy={radius}
            r={r}
            stroke={theme.colors.dialLine}
            strokeWidth={width}
            strokeDasharray={dashes}
          />
        )}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
  },
});
