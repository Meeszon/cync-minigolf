import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { glideInY } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import type { OrderRejection } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { refusedCopy } from './refused-view';

interface RefusedNoteProps {
  reason: OrderRejection;
  during: 'order' | 'payment';
  /** Only a declined card can be swapped for another. */
  onCards: () => void;
  style?: StyleProp<ViewStyle>;
}

export function RefusedNote({ reason, during, onCards, style }: RefusedNoteProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { title, line } = refusedCopy(reason, during);
  const declined = reason === 'declined';
  return (
    <Animated.View
      style={style}
      entering={glideInY(1, theme.motion.glide.title, reduceMotion)}
      exiting={FadeOut.duration(theme.motion.glide.out).reduceMotion(ReduceMotion.Never)}
    >
      <PressableScale
        press={declined ? 'pill' : 'none'}
        disabled={!declined}
        onPress={onCards}
        accessibilityRole={declined ? 'button' : 'alert'}
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${title} ${line}`}
        accessibilityHint={declined ? copy.order.refused.cardsHint : undefined}
        testID="order-refused"
        style={styles.note}
      >
        <Svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke={theme.colors.text}
          strokeWidth={2.2}
          strokeLinecap="round"
        >
          <Circle cx={12} cy={12} r={10} />
          <Path d="M12 7v6M12 17h.01" />
        </Svg>
        <ThemedText variant="couponLine" numberOfLines={2} style={styles.text}>
          <ThemedText variant="orderNoteBold">{title}</ThemedText> {line}
        </ThemedText>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  text: {
    flex: 1,
  },
});
