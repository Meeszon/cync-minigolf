import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { TicketPaper } from '@/components/ticket/ticket-paper';
import type { MenuItemId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { holeInOneColors } from '../hole-in-one/hole-in-one-layout';
import { enterFrom } from './enter-from';
import { menuColors, ticketLayout, ticketParts, type TicketSize } from './order-menu-layout';
import { ticketView } from './order-view';
import { useKept } from './use-kept';
import type { TicketMotion } from './use-ticket-motion';

interface CouponTicketProps {
  shown: boolean;
  motion: TicketMotion;
  print: string;
  freeItem: MenuItemId | null;
}

/** The ticket's width wherever it shows: the screen less its insets. */
export function useTicketWidth(): number {
  const theme = useTheme();
  const window = useWindowDimensions();
  return window.width - 2 * theme.layout.screenInset;
}

/**
 * The round's coupon under the title, in the menu cards' two lines. Not a button: adding a drink
 * uses it.
 */
export function CouponTicket({ shown, motion, print, freeItem }: CouponTicketProps) {
  const width = useTicketWidth();
  const held = useKept(shown ? (freeItem ?? 'unused') : null, shown);
  if (held === null) return null;

  const used = held === 'unused' ? null : held;
  const view = ticketView(used);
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
        <TicketFace
          size={ticketLayout}
          width={width}
          print={print}
          name={view.title}
          line={view.line}
          used={used !== null}
        />
      </Animated.View>
    </Animated.View>
  );
}

interface TicketFaceProps {
  size: TicketSize;
  width: number;
  print: string;
  name: string;
  line: string;
  used: boolean;
  /** Drawn over the paper, under the words. */
  children?: ReactNode;
}

/** The Free drink card at any size, in a box of `width` × `size.height` that its parent gives it. */
export const TicketFace = memo(function TicketFace({
  size,
  width,
  print,
  name,
  line,
  used,
  children,
}: TicketFaceProps) {
  const at = useMemo(() => placesOf(size), [size]);
  return (
    <>
      <Paper size={size} width={width} print={print} />
      {children}
      <View style={at.words}>
        <ThemedText variant={size.name} color={holeInOneColors.ink} numberOfLines={1}>
          {name}
        </ThemedText>
        <TicketLine line={line} gap={size.lineGap} />
      </View>
      <View style={at.mark}>
        <UsedMark used={used} print={print} size={size.mark} />
      </View>
    </>
  );
});

function placesOf(size: TicketSize) {
  const { markRight, textGap, markGap } = ticketParts;
  return {
    words: {
      ...styles.words,
      left: size.stub + textGap,
      right: markRight + size.mark + markGap,
    },
    mark: {
      position: 'absolute',
      right: markRight,
      top: (size.height - size.mark) / 2,
      width: size.mark,
      height: size.mark,
    },
  } as const;
}

const Paper = memo(function Paper({
  size,
  width,
  print,
}: {
  size: TicketSize;
  width: number;
  print: string;
}) {
  const shape = useMemo(() => ({ ...size, width }), [size, width]);
  const cup = { left: (size.stub - size.cup) / 2, top: (size.height - size.cup) / 2 };
  return (
    <>
      <TicketPaper
        shape={shape}
        shadow={ticketParts.shadow}
        paper={holeInOneColors.paper}
        print={print}
      />
      <View style={[styles.cup, cup]}>
        <Icon name="cup" size={size.cup} color={holeInOneColors.paper} />
      </View>
    </>
  );
});

function TicketLine({ line, gap }: { line: string; gap: number }) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { line: duration, lineFrom } = motion.orderMenu.ticket;
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View
        key={line}
        entering={enterFrom({ y: lineFrom, duration }, reduceMotion)}
        style={{ marginTop: gap }}
      >
        <ThemedText variant="couponLine" color={holeInOneColors.muted} numberOfLines={1}>
          {line}
        </ThemedText>
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

function UsedMark({ used, print, size }: { used: boolean; print: string; size: number }) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { line: duration, lineFrom } = motion.orderMenu.ticket;
  return (
    <LayoutAnimationConfig skipEntering>
      {used ? (
        <Animated.View
          entering={enterFrom({ y: lineFrom, duration }, reduceMotion)}
          style={[styles.filled, { borderRadius: size / 2, backgroundColor: print }]}
        >
          <Icon name="check" size={ticketParts.check} color={holeInOneColors.paper} />
        </Animated.View>
      ) : (
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={size / 2 - 1}
            fill="none"
            stroke={menuColors.ticketDash}
            strokeWidth={2}
            // 12 even dashes round the circle.
            strokeDasharray={(Math.PI * (size - 2)) / 24}
          />
        </Svg>
      )}
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  ticket: {
    marginTop: ticketLayout.above,
    height: ticketLayout.height,
  },
  cup: {
    position: 'absolute',
  },
  words: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  filled: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
