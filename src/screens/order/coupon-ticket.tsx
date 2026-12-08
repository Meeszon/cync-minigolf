import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Mask, Rect } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import type { MenuItemId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { holeInOneColors } from '../hole-in-one/hole-in-one-layout';
import { HIO_COPY } from '../hole-in-one/hole-in-one-view';
import { enterFrom } from './enter-from';
import { menuColors, ticketLayout } from './order-menu-layout';
import { ticketView } from './order-view';
import { useKept } from './use-kept';
import { useTicketMotion } from './use-ticket-motion';

interface CouponTicketProps {
  shown: boolean;
  /** The menu is out of sight. */
  away: boolean;
  print: string;
  freeItem: MenuItemId | null;
}

/** The round's unused coupon, under the title. Not a button: adding a drink uses it. */
export function CouponTicket({ shown, away, print, freeItem }: CouponTicketProps) {
  const theme = useTheme();
  const window = useWindowDimensions();
  const motion = useTicketMotion(shown, away);
  const held = useKept(shown ? (freeItem ?? 'unused') : null, shown);
  if (held === null) return null;

  const used = held === 'unused' ? null : held;
  const view = ticketView(used);
  const width = window.width - 2 * theme.layout.screenInset;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={motion.room}
    >
      <Animated.View
        testID="coupon-ticket"
        accessible
        accessibilityRole="image"
        accessibilityLabel={view.label}
        style={[styles.ticket, { width }, motion.ticket]}
      >
        <Paper width={width} print={print} />
        <View style={styles.words}>
          <ThemedText variant="couponCaps" color={holeInOneColors.muted} numberOfLines={1}>
            {HIO_COPY.onTheHouse}
          </ThemedText>
          <ThemedText
            variant="ticketTitle"
            color={holeInOneColors.ink}
            numberOfLines={1}
            style={styles.line}
          >
            {HIO_COPY.prize}
          </ThemedText>
          <TicketLine line={view.line} />
        </View>
        <UsedMark used={used !== null} print={print} />
      </Animated.View>
    </Animated.View>
  );
}

const Paper = memo(function Paper({ width, print }: { width: number; print: string }) {
  const t = ticketLayout;
  return (
    <>
      <View style={styles.shadow} />
      <Svg width={width} height={t.height}>
        <Defs>
          <Mask id="order-ticket">
            <Rect width={width} height={t.height} rx={t.radius} fill="white" />
            <Circle cx={t.stub} cy={0} r={t.notch} fill="black" />
            <Circle cx={t.stub} cy={t.height} r={t.notch} fill="black" />
          </Mask>
        </Defs>
        <G mask="url(#order-ticket)">
          <Rect width={width} height={t.height} fill={holeInOneColors.paper} />
          <Rect width={t.stub} height={t.height} fill={print} />
        </G>
        {Array.from({ length: t.holes }, (_, i) => (
          <Circle
            key={i}
            cx={t.holesX}
            cy={t.holesFrom + i * t.holesGap}
            r={t.hole}
            fill={holeInOneColors.perforation}
          />
        ))}
      </Svg>
      <View style={styles.cup}>
        <Icon name="cup" size={t.cup} color={holeInOneColors.paper} />
      </View>
    </>
  );
});

function TicketLine({ line }: { line: string }) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { line: duration, lineFrom } = motion.orderMenu.ticket;
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View
        key={line}
        entering={enterFrom({ y: lineFrom, duration }, reduceMotion)}
        style={styles.line}
      >
        <ThemedText variant="couponLine" color={holeInOneColors.muted} numberOfLines={1}>
          {line}
        </ThemedText>
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

function UsedMark({ used, print }: { used: boolean; print: string }) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { line: duration, lineFrom } = motion.orderMenu.ticket;
  const { mark, check } = ticketLayout;
  return (
    <View style={styles.mark}>
      <LayoutAnimationConfig skipEntering>
        {used ? (
          <Animated.View
            entering={enterFrom({ y: lineFrom, duration }, reduceMotion)}
            style={[styles.filled, { backgroundColor: print }]}
          >
            <Icon name="check" size={check} color={holeInOneColors.paper} />
          </Animated.View>
        ) : (
          <Svg width={mark} height={mark}>
            <Circle
              cx={mark / 2}
              cy={mark / 2}
              r={mark / 2 - 1}
              fill="none"
              stroke={menuColors.ticketDash}
              strokeWidth={2}
              strokeDasharray={DASH}
            />
          </Svg>
        )}
      </LayoutAnimationConfig>
    </View>
  );
}

// 12 even dashes round the circle.
const DASH = (Math.PI * (ticketLayout.mark - 2)) / 24;

const styles = StyleSheet.create({
  ticket: {
    marginTop: ticketLayout.above,
    height: ticketLayout.height,
  },
  shadow: {
    ...StyleSheet.absoluteFill,
    borderRadius: ticketLayout.radius,
    boxShadow: menuColors.ticketShadow,
  },
  cup: {
    position: 'absolute',
    left: ticketLayout.cupLeft,
    top: ticketLayout.cupTop,
  },
  words: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: ticketLayout.textLeft,
    right: ticketLayout.textRight,
    justifyContent: 'center',
  },
  line: {
    marginTop: ticketLayout.lineGap,
  },
  mark: {
    position: 'absolute',
    right: ticketLayout.markRight,
    top: (ticketLayout.height - ticketLayout.mark) / 2,
    width: ticketLayout.mark,
    height: ticketLayout.mark,
  },
  filled: {
    flex: 1,
    borderRadius: ticketLayout.mark / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
