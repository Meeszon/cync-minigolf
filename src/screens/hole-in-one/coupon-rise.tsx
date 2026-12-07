import { memo } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';

import { HOLE_IN_ONE } from '@/components/ball/hole-in-one';

import { Coupon } from './coupon';
import { holeInOneLayout } from './hole-in-one-layout';
import { couponAt, sheenAt, type MomentLayout } from './moment-plan';
import { sinceBack, type ClockProps } from './use-moment-clock';

/** The camera's tilt: the hole is an ellipse half as tall as it is wide. */
const SQUASH = 0.5;
/** The copy in the hole is gone before the sheen runs. */
const NO_SHEEN = { opacity: 0 };

interface CouponRiseProps extends ClockProps {
  layout: MomentLayout;
  cupY: number;
  width: number;
  height: number;
  print: string;
  waitAt: number;
}

/**
 * The coupon rising out of the hole: until the hole has shut under it, only what is above the
 * hole's middle, or inside the hole, shows; then all of it. A tap drops it into the Order tab.
 *
 * Clipped by plain views, not a MaskedView: `@react-native-masked-view/masked-view` is a legacy
 * (Paper) component that runs through the New Architecture's interop layer (DECISIONS: Hole in one
 * after the first phone check). Two copies of
 * the ticket on one clock: one in a box that ends at the hole's middle (it grows to the whole
 * screen once the hole has shut), one in the lower half of the hole (a circle clip squashed to the
 * hole's ellipse, its content unsquashed), hidden once the hole has shut. The two regions meet on
 * one pixel row and never overlap, so nothing is drawn twice.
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
}: CouponRiseProps) {
  const { coupon } = holeInOneLayout;
  const frame = useDerivedValue(() => {
    const c = clock.get();
    return couponAt(reduced, Math.max(0, c), sinceBack(c, backAt.get()), layout);
  });
  // Each copy has its own style (one animated style per view).
  const ticket = useAnimatedStyle(() => {
    const f = frame.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.x - coupon.width / 2 },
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
        { translateX: f.x - coupon.width / 2 },
        { translateY: f.y - coupon.height / 2 },
        { scale: f.scale },
      ],
    };
  });
  // The line both clips meet on, on the pixel grid so they leave no seam.
  const line = PixelRatio.roundToNearestPixel(cupY);
  const upper = useAnimatedStyle(() => ({ height: frame.get().clipped ? line : height }));
  const inHole = useAnimatedStyle(() => ({ opacity: frame.get().clipped ? 1 : 0 }));
  const sheen = useAnimatedStyle(() => {
    const s = sheenAt(reduced, Math.max(0, clock.get()), waitAt);
    return { opacity: s.opacity, transform: [{ skewX: coupon.sheenSkew }, { translateX: s.x }] };
  });
  const rx = HOLE_IN_ONE.radius * layout.radius;
  // The hole's square before it is squashed, from the lower box's top.
  const holeLeft = layout.ballX - rx;
  const holeTop = cupY - rx;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.clip, { top: 0, left: 0, width }, upper]}>
        <Animated.View style={[styles.ticket, ticket]}>
          <Coupon print={print} sheenStyle={sheen} />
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
              <Coupon print={print} sheenStyle={NO_SHEEN} />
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
