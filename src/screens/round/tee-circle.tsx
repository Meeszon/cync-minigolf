import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { ringStroke } from './tee-gap';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface TeeCircleProps {
  x: number;
  y: number;
  /** Smaller with 5 and 6 players. */
  scale: number;
  /** Its fade and its landing flash (`useTee`). */
  shown: SharedValue<number>;
  ring: SharedValue<number>;
}

/** The dashed tee circle each ball rolls onto. */
export const TeeCircle = memo(function TeeCircle({ x, y, scale, shown, ring }: TeeCircleProps) {
  const theme = useTheme();
  const { ball, teeRadius, teeStroke, teeStrokeLanded, teeDash } = theme.round;
  const base = theme.roundFade.tee;
  const animatedProps = useAnimatedProps(() =>
    ringStroke(shown.get(), ring.get(), base, teeStroke, teeStrokeLanded),
  );

  const size = ball * scale;
  return (
    <View
      pointerEvents="none"
      style={[styles.box, { left: x - size / 2, top: y - size / 2, width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${ball} ${ball}`} fill="none">
        <AnimatedCircle
          cx={ball / 2}
          cy={ball / 2}
          r={teeRadius}
          stroke={theme.colors.text}
          strokeLinecap="round"
          strokeDasharray={teeDash}
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    overflow: 'visible',
  },
});
