import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import type { ViewStyle } from 'react-native';

import { HIO_COPY } from './hole-in-one-view';

/** The paper's outline: a rounded rect with a half-round notch top and bottom at the stub's edge. */
function ticketPath(w: number, h: number, r: number, stub: number, notch: number): string {
  const a = stub - notch;
  const b = stub + notch;
  return [
    `M${r} 0H${a}A${notch} ${notch} 0 0 0 ${b} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}`,
    `V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${b}A${notch} ${notch} 0 0 0 ${a} ${h}`,
    `H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`,
  ].join('');
}

interface CouponProps {
  /** The stub: the ball's logo colour. */
  print: string;
  /** The sheen band's motion (it runs once as the ticket lands). */
  sheenStyle: AnimatedStyle<ViewStyle>;
}

/**
 * The hole-in-one coupon (the walkthrough's Ticket, picked 27 Nov): white paper, 290 × 150, a stub
 * in the player's ball colour with a glass on it and a line of perforation, "ON THE HOUSE",
 * "Free drink", "Use it today". The paper and its drop shadow are drawn once; only the sheen moves.
 */
export const Coupon = memo(function Coupon({ print, sheenStyle }: CouponProps) {
  const theme = useTheme();
  const c = theme.holeInOne.coupon;
  const colors = theme.holeInOneColors;
  const outline = ticketPath(c.width, c.height, c.radius, c.stub, c.notch);
  const holes = Array.from({ length: c.holes }, (_, i) => c.holesFrom + i * c.holesGap);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${HIO_COPY.prize}, ${HIO_COPY.onTheHouse.toLowerCase()}`}
      style={{ width: c.width, height: c.height }}
    >
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: c.radius, boxShadow: c.shadow }]}
      />
      <Svg width={c.width} height={c.height} viewBox={`0 0 ${c.width} ${c.height}`}>
        <Defs>
          <ClipPath id="hio-ticket">
            <Path d={outline} />
          </ClipPath>
        </Defs>
        <G clipPath="url(#hio-ticket)">
          <Rect width={c.width} height={c.height} fill={colors.paper} />
          <Rect width={c.stub} height={c.height} fill={print} />
        </G>
        <G fill={colors.perforation}>
          {holes.map((y) => (
            <Circle key={y} cx={c.holesX} cy={y} r={c.hole} />
          ))}
        </G>
        <G
          transform={`translate(${c.iconX} ${c.height / 2}) scale(${c.iconScale})`}
          fill={colors.paper}
          stroke={colors.paper}
          strokeWidth={18}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <Path d="M-46 -40H46L34 62H-34Z" />
          <Path d="M8 -40 24 -82H52" fill="none" />
        </G>
      </Svg>
      <View
        pointerEvents="none"
        style={[
          styles.sheenBox,
          {
            left: c.stub,
            borderTopRightRadius: c.radius,
            borderBottomRightRadius: c.radius,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.sheen,
            {
              left: c.sheenFrom,
              width: c.sheenWidth,
              backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${colors.sheen} 50%, rgba(255,255,255,0) 100%)`,
            },
            sheenStyle,
          ]}
        />
      </View>
      <View pointerEvents="none" style={[styles.words, { left: c.textLeft, right: c.textRight }]}>
        <ThemedText variant="couponCaps" color={colors.muted} numberOfLines={1}>
          {HIO_COPY.onTheHouse}
        </ThemedText>
        <ThemedText
          variant="couponPrize"
          color={colors.ink}
          numberOfLines={1}
          style={{ marginTop: c.prizeGap }}
        >
          {HIO_COPY.prize}
        </ThemedText>
        <ThemedText
          variant="couponLine"
          color={colors.muted}
          numberOfLines={1}
          style={{ marginTop: c.useGap }}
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
