import { memo } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { HOLE_IN_ONE } from '@/components/ball/hole-in-one';
import { useTicketWidth } from '@/components/ticket/ticket-face';

import { Coupon } from './coupon';
import { holeInOneLayout } from './hole-in-one-layout';
import { couponAt, sheenAt } from './moment-overlay';
import type { MomentLayout } from './moment-plan';
import { sinceBack, type ClockProps } from './use-moment-clock';

// The camera's tilt: the hole is an ellipse half as tall as it is wide.
const SQUASH = 0.5;
// The copy in the hole is gone before the sheen runs.
const NO_SHEEN = { opacity: 0 };

interface CouponRiseProps extends ClockProps {
  layout: MomentLayout;
  cupY: number;
  width: number;
  height: number;
  print: string;
  waitAt: number;
  /** The tap was Order your drink. */
  ordered: SharedValue<boolean>;
}

/**
 * Until the hole has shut, only what is above its middle or inside it shows: two copies of the
 * ticket clipped by plain views, not a MaskedView (DECISIONS: No MaskedView in the moment).
 */
export const CouponRise = memo(function CouponRise({
  clock,
  backAt,
  reduced,
  layout,
  cupY,
  width,
  height,
  print,
  waitAt,
  ordered,
}: CouponRiseProps) {
  const { coupon, sheen } = holeInOneLayout;
  const ticketWidth = useTicketWidth();
  const skew = `${-sheen.skew}deg`;
  // Until it is clear of the right edge, its leaning lower corner too.
  const travel =
    ticketWidth -
    coupon.stub -
    sheen.from +
    Math.tan((sheen.skew * Math.PI) / 180) * (coupon.height / 2 + sheen.bleed);
  const frame = useDerivedValue(() => {
    const c = clock.get();
    return couponAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), layout, ordered.get());
  });
  // Each copy has its own style (one animated style per view).
  const ticket = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.x - ticketWidth / 2 },
        { translateY: f.y - coupon.height / 2 },
        { scale: f.scale },
      ],
    };
  });
  const ticketInHole = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.x - ticketWidth / 2 },
        { translateY: f.y - coupon.height / 2 },
        { scale: f.scale },
      ],
    };
  });
  // The line both clips meet on, on the pixel grid so they leave no seam.
  const line = PixelRatio.roundToNearestPixel(cupY);
  const upper = useAnimatedStyle(() => ({ height: frame.get().clipped ? line : height }));
  const inHole = useAnimatedStyle(() => ({ opacity: frame.get().clipped ? 1 : 0 }));
  const sheenStyle = useAnimatedStyle(() => {
    const s = sheenAt(reduced, Math.max(0, clock.get()), waitAt, travel);
    return { opacity: s.opacity, transform: [{ skewX: skew }, { translateX: s.x }] };
  });
  const rx = HOLE_IN_ONE.radius * layout.radius;
  // The hole's square before it is squashed, from the lower box's top.
  const holeLeft = layout.ballX - rx;
  const holeTop = cupY - rx;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.clip, { top: 0, left: 0, width }, upper]}>
        <Animated.View style={[styles.ticket, ticket]}>
          <Coupon width={ticketWidth} print={print} sheenStyle={sheenStyle} />
        </Animated.View>
      </Animated.View>
      <Animated.View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.clip,
          { top: line, left: 0, width, height: Math.max(0, height - line) },
          inHole,
        ]}
      >
        <View
          style={[
            styles.clip,
            {
              left: holeLeft,
              top: holeTop - line,
              width: 2 * rx,
              height: 2 * rx,
              borderRadius: rx,
              transform: [{ scaleY: SQUASH }],
            },
          ]}
        >
          <View
            style={[
              styles.unsquash,
              { width: 2 * rx, height: 2 * rx, transform: [{ scaleY: 1 / SQUASH }] },
            ]}
          >
            <Animated.View
              style={[styles.ticket, { left: -holeLeft, top: -holeTop }, ticketInHole]}
            >
              <Coupon width={ticketWidth} print={print} sheenStyle={NO_SHEEN} />
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    overflow: 'hidden',
  },
  unsquash: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  ticket: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
