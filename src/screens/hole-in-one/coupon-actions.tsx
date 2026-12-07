import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { HIO_COPY } from './hole-in-one-view';
import { buttonAt, subAt } from './moment-plan';
import { sinceBack, type ClockProps } from './use-moment-clock';

interface CouponActionsProps extends ClockProps {
  waitAt: number;
  subTop: number;
  bottom: number;
  tappable: boolean;
  onBack: () => void;
}

/** The line under the coupon, and its two buttons; either drops the coupon into Order. */
export const CouponActions = memo(function CouponActions({
  clock,
  backAt,
  reduced,
  waitAt,
  subTop,
  bottom,
  tappable,
  onBack,
}: CouponActionsProps) {
  const theme = useTheme();
  const hl = theme.holeInOne;
  const sub = useAnimatedStyle(() => {
    const c = clock.get();
    const s = subAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: s.opacity, transform: [{ translateY: s.y }] };
  });
  const primary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = hl.primaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const secondary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = hl.secondaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const inset = theme.layout.screenInset;
  const secondaryBottom = bottom + hl.secondaryBottom;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[styles.sub, { top: subTop, left: hl.subInset, right: hl.subInset }, sub]}
      >
        <ThemedText
          variant="momentLine"
          color={theme.holeInOneColors.onDimSoft}
          style={styles.centre}
        >
          {HIO_COPY.sub}
        </ThemedText>
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[
          styles.button,
          {
            left: inset,
            right: inset,
            bottom: secondaryBottom + hl.secondaryHeight + hl.buttonGap,
          },
          primary,
        ]}
      >
        {/* OPEN: Order your drink opens Order (M2); until then it keeps playing. */}
        <PrimaryButton label={HIO_COPY.order} onPress={onBack} height={hl.buttonHeight} />
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[styles.button, { left: inset, right: inset, bottom: secondaryBottom }, secondary]}
      >
        <TextButton label={HIO_COPY.keepPlaying} onPress={onBack} height={hl.secondaryHeight} />
      </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  sub: {
    position: 'absolute',
  },
  centre: {
    textAlign: 'center',
  },
  button: {
    position: 'absolute',
  },
});
