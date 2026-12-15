import { memo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { TicketFace } from '@/components/ticket/ticket-face';
import { ticketView } from '@/order/coupon-view';

import { holeInOneColors, holeInOneLayout } from './hole-in-one-layout';

const UNUSED = ticketView(null);

interface CouponProps {
  width: number;
  /** The ball's logo colour, for the stub. */
  print: string;
  sheenStyle: AnimatedStyle<ViewStyle>;
}

/** Order's Free drink card at the moment's size. The paper is drawn once; only the sheen moves. */
export const Coupon = memo(function Coupon({ width, print, sheenStyle }: CouponProps) {
  const { coupon, sheen } = holeInOneLayout;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={UNUSED.label}
      style={{ width, height: coupon.height }}
    >
      <TicketFace
        size={coupon}
        width={width}
        print={print}
        name={UNUSED.title}
        line={UNUSED.line}
        used={false}
      >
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
                top: -sheen.bleed,
                bottom: -sheen.bleed,
                left: sheen.from,
                width: sheen.width,
                backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${holeInOneColors.sheen} 50%, rgba(255,255,255,0) 100%)`,
              },
              sheenStyle,
            ]}
          />
        </View>
      </TicketFace>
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
  },
});
