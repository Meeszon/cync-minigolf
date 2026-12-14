import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { G, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { TicketPaper } from '@/components/ticket/ticket-paper';
import type { ViewStyle } from 'react-native';

import { holeInOneColors, holeInOneLayout } from './hole-in-one-layout';
import { HIO_COPY } from './hole-in-one-view';

interface CouponProps {
  /** The ball's logo colour, for the stub. */
  print: string;
  sheenStyle: AnimatedStyle<ViewStyle>;
}

/** The free-drink ticket. The paper and its shadow are drawn once; only the sheen moves. */
export const Coupon = memo(function Coupon({ print, sheenStyle }: CouponProps) {
  const { coupon } = holeInOneLayout;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${HIO_COPY.prize}, ${HIO_COPY.onTheHouse.toLowerCase()}`}
      style={{ width: coupon.width, height: coupon.height }}
    >
      <TicketPaper
        shape={coupon}
        shadow={coupon.shadow}
        paper={holeInOneColors.paper}
        print={print}
      >
        <G
          transform={`translate(${coupon.iconX} ${coupon.height / 2}) scale(${coupon.iconScale})`}
          fill={holeInOneColors.paper}
          stroke={holeInOneColors.paper}
          strokeWidth={18}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <Path d="M-46 -40H46L34 62H-34Z" />
          <Path d="M8 -40 24 -82H52" fill="none" />
        </G>
      </TicketPaper>
      <View
        pointerEvents="none"
        style={[
          styles.sheenBox,
          {
            left: coupon.stub,
            borderTopRightRadius: coupon.radius,
            borderBottomRightRadius: coupon.radius,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.sheen,
            {
              left: coupon.sheenFrom,
              width: coupon.sheenWidth,
              backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${holeInOneColors.sheen} 50%, rgba(255,255,255,0) 100%)`,
            },
            sheenStyle,
          ]}
        />
      </View>
      <View
        pointerEvents="none"
        style={[styles.words, { left: coupon.textLeft, right: coupon.textRight }]}
      >
        <ThemedText variant="couponCaps" color={holeInOneColors.muted} numberOfLines={1}>
          {HIO_COPY.onTheHouse}
        </ThemedText>
        <ThemedText
          variant="couponPrize"
          color={holeInOneColors.ink}
          numberOfLines={1}
          style={{ marginTop: coupon.prizeGap }}
        >
          {HIO_COPY.prize}
        </ThemedText>
        <ThemedText
          variant="couponLine"
          color={holeInOneColors.muted}
          numberOfLines={1}
          style={{ marginTop: coupon.useGap }}
        >
          {HIO_COPY.useIt}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sheenBox: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: -20,
    bottom: -20,
  },
  words: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
