import { memo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { holeInOneColors, holeInOneLayout } from './hole-in-one-layout';
import { buttonAt, subAt } from './moment-overlay';
import { sinceBack, type ClockProps } from './use-moment-clock';

interface CouponActionsProps extends ClockProps {
  waitAt: number;
  subTop: number;
  bottom: number;
  tappable: boolean;
  onKeepPlaying: () => void;
  onOrder: () => void;
}

/** The line under the coupon, and its two buttons: Keep playing and Order your drink. */
export const CouponActions = memo(function CouponActions({
  clock,
  backAt,
  reduced,
  waitAt,
  subTop,
  bottom,
  tappable,
  onKeepPlaying,
  onOrder,
}: CouponActionsProps) {
  const theme = useTheme();
  const copy = useCopy();
  const sub = useAnimatedStyle(() => {
    const c = clock.get();
    const s = subAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: s.opacity, transform: [{ translateY: s.y }] };
  });
  const primary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = holeInOneLayout.primaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const secondary = useAnimatedStyle(() => {
    const c = clock.get();
    const delay = holeInOneLayout.secondaryDelay;
    const b = buttonAt(reduced, delay, Math.max(0, c), sinceBack(c, backAt.get()), waitAt);
    return { opacity: b.opacity, transform: [{ translateY: b.y }] };
  });
  const inset = theme.layout.screenInset;
  const secondaryBottom = bottom + holeInOneLayout.secondaryBottom;
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sub,
          { top: subTop, left: holeInOneLayout.subInset, right: holeInOneLayout.subInset },
          sub,
        ]}
      >
        <ThemedText variant="momentLine" color={holeInOneColors.onDimSoft} style={styles.centre}>
          {copy.round.holeInOne.sub}
        </ThemedText>
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[
          styles.button,
          {
            left: inset,
            right: inset,
            bottom: secondaryBottom + holeInOneLayout.secondaryHeight + holeInOneLayout.buttonGap,
          },
          primary,
        ]}
      >
        <PrimaryButton
          label={copy.round.holeInOne.order}
          onPress={onOrder}
          testID="coupon-order"
          height={holeInOneLayout.buttonHeight}
        />
      </Animated.View>
      <Animated.View
        pointerEvents={tappable ? 'auto' : 'none'}
        style={[styles.button, { left: inset, right: inset, bottom: secondaryBottom }, secondary]}
      >
        <TextButton
          label={copy.round.holeInOne.keepPlaying}
          onPress={onKeepPlaying}
          testID="coupon-keep-playing"
          height={holeInOneLayout.secondaryHeight}
        />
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
