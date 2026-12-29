import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { FadeOut, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { EnterView } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import type { OrderRejection } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { refusedCopy, type RefusedDuring } from './refused-view';

interface RefusedNoteProps {
  reason: OrderRejection;
  during: RefusedDuring;
  onCards?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function RefusedNote({ reason, during, onCards, style }: RefusedNoteProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { title, line } = refusedCopy(reason, during);
  const { glide, glideReduced } = theme.motion;
  const pace = reduceMotion ? glideReduced : glide;
  const opensCards = reason === 'declined' && onCards !== undefined;
  return (
    <EnterView
      style={style}
      y={glide.from * glide.title}
      duration={pace.in}
      delay={pace.gap}
      exiting={FadeOut.duration(glide.out).reduceMotion(ReduceMotion.Never)}
    >
      <PressableScale
        press={opensCards ? 'pill' : 'none'}
        disabled={!opensCards}
        onPress={onCards}
        accessibilityRole={opensCards ? 'button' : 'alert'}
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${title} ${line}`}
        accessibilityHint={opensCards ? copy.order.refused.cardsHint : undefined}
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
        <ThemedText variant="couponLine" style={styles.text}>
          <ThemedText variant="orderNoteBold">{title}</ThemedText> {line}
        </ThemedText>
      </PressableScale>
    </EnterView>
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
