import { useCallback, useEffect, useRef } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { logGesture, touchLogOn, useTouchLogValues } from '@/monitoring/touch-log';
import { motion } from '@/theme/motion';

import { evenWhenReduced } from './easing';
import { useGlide } from './glide-screen';
import { pageUnder, rubberBand, swipeTo, type SwipeSide } from './swipe';

export interface PageSwipeOptions {
  shown: boolean;
  enabled: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  fromEdge: boolean;
  staysOnPage: boolean;
  sidewaysScroll: boolean;
  log: string;
}

const { pageSwipe } = motion;

// Safari's own back and forward swipes start at the sides of the window.
const BETWEEN_EDGES =
  Platform.OS === 'web' ? { left: -pageSwipe.edge, right: -pageSwipe.edge } : undefined;
const AT_EDGE = { left: 0, width: pageSwipe.edge };
const NEVER = 100_000;

export function usePageSwipe({
  shown,
  enabled,
  onLeft,
  onRight,
  fromEdge,
  staysOnPage,
  sidewaysScroll,
  log,
}: PageSwipeOptions) {
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const glide = useGlide();
  const arrivals = glide?.arrivals;
  const on = useSharedValue(shown && enabled);
  const scrolled = useSharedValue(false);
  const drag = useSharedValue(0);
  const base = useSharedValue(0);
  const pulled = useSharedValue(0);
  const dragging = useSharedValue(false);
  const spent = useSharedValue(false);
  const active = useDerivedValue(() => on.get() && !scrolled.get());
  const left = !!onLeft;
  const right = !!onRight;

  const latest = useRef({ shown, onLeft, onRight, glide });
  useEffect(() => {
    latest.current = { shown, onLeft, onRight, glide };
  });
  useEffect(() => on.set(shown && enabled), [enabled, on, shown]);
  const logName = `PAGE ${log}`;
  useTouchLogValues(logName, { shown, enabled, left, right, fromEdge, sidewaysScroll });
  const logBegin = useCallback(
    (values: Record<string, unknown>) => {
      const { shown: isShown, glide: page } = latest.current;
      const away = page?.isAway() ?? 'none';
      logGesture(logName, 'begin', { ...values, shown: isShown, enabled, left, right, away });
    },
    [enabled, left, logName, right],
  );

  const settle = useCallback(
    (velocity: number) => {
      'worklet';
      spent.set(false);
      drag.set(
        withSpring(0, {
          ...evenWhenReduced,
          duration: pageSwipe.spring.duration,
          dampingRatio: reduceMotion ? 1 : pageSwipe.spring.dampingRatio,
          velocity,
        }),
      );
    },
    [drag, reduceMotion, spent],
  );
  const reset = useCallback(() => {
    'worklet';
    dragging.set(false);
    spent.set(false);
    drag.set(0);
  }, [drag, dragging, spent]);

  useEffect(() => {
    if (shown) reset();
  }, [reset, shown]);
  useAnimatedReaction(
    () => arrivals?.get() ?? 0,
    (now, before) => {
      if (before !== null && now !== before) reset();
    },
  );
  useAnimatedReaction(
    () => active.get(),
    (now) => {
      if (now || !dragging.get()) return;
      dragging.set(false);
      settle(0);
    },
  );

  const check = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (check.current) clearTimeout(check.current);
    },
    [],
  );
  const turn = useCallback(
    (side: SwipeSide) => {
      const now = latest.current;
      const open = side === 'left' ? now.onLeft : now.onRight;
      const away = now.glide?.isAway() ?? 'none';
      const refused = !open || !now.shown || away === true;
      logGesture('TURN', log, { side, refused, handler: !!open, shown: now.shown, away });
      if (!open || !now.shown || now.glide?.isAway()) {
        settle(0);
        return;
      }
      open();
      if (staysOnPage) return;
      if (check.current) clearTimeout(check.current);
      check.current = setTimeout(() => {
        const { shown: stillShown, glide: page } = latest.current;
        if (stillShown && !page?.isAway()) {
          logGesture('TURN', log, { side, stayed: true });
          settle(0);
        }
      }, pageSwipe.refusedAfter);
    },
    [log, settle, staysOnPage],
  );

  const { slop, scroll } = pageSwipe;
  const rightOnly = fromEdge || sidewaysScroll;
  const pan = usePanGesture({
    testID: 'page-swipe',
    // Gesture Handler reads a shared value before the change just made to it has landed.
    enabled: sidewaysScroll ? active : shown && enabled,
    hitSlop: fromEdge ? AT_EDGE : BETWEEN_EDGES,
    activeOffsetX: [rightOnly ? -NEVER : -slop, slop],
    failOffsetX: [rightOnly ? -slop : -NEVER, NEVER],
    failOffsetY: [-scroll, scroll],
    maxPointers: 1,
    onBegin: (e) => {
      'worklet';
      if (!touchLogOn) return;
      const at = { x: e.absoluteX, y: e.absoluteY, active: active.get(), scrolled: scrolled.get() };
      const drags = { spent: spent.get(), dragging: dragging.get(), drag: drag.get() };
      scheduleOnRN(logBegin, { ...at, ...drags });
    },
    onFinalize: (e) => {
      'worklet';
      if (!touchLogOn) return;
      const { canceled, absoluteX: x, absoluteY: y } = e;
      scheduleOnRN(logGesture, logName, 'finalize', { canceled, x, y });
    },
    onActivate: (e) => {
      'worklet';
      if (touchLogOn) {
        scheduleOnRN(logGesture, logName, 'activate', { dx: e.translationX, spent: spent.get() });
      }
      if (spent.get()) return;
      cancelAnimation(drag);
      base.set(drag.get() - e.translationX);
      pulled.set(drag.get());
      dragging.set(true);
    },
    onUpdate: (e) => {
      'worklet';
      if (!dragging.get()) return;
      const x = base.get() + e.translationX;
      pulled.set(x);
      drag.set(pageUnder(x, { left, right }) ? x : rubberBand(x, pageSwipe.rubber));
    },
    onDeactivate: (e) => {
      'worklet';
      if (touchLogOn) {
        const { canceled, translationX: dx, velocityX: vx } = e;
        const values = { canceled, dx, vx, dragging: dragging.get(), pulled: pulled.get(), width };
        scheduleOnRN(logGesture, logName, 'deactivate', values);
      }
      if (!dragging.get()) return;
      dragging.set(false);
      const x = pulled.get();
      const velocity = e.velocityX;
      const side = e.canceled ? null : swipeTo({ x, velocity, width, left, right }, pageSwipe);
      if (!side) {
        settle(e.canceled || !pageUnder(x, { left, right }) ? 0 : velocity);
        return;
      }
      if (staysOnPage) {
        settle(0);
      } else {
        spent.set(true);
        if (!reduceMotion && velocity * x > 0) {
          drag.set(withDecay({ ...evenWhenReduced, velocity, clamp: [-width, width] }));
        }
      }
      scheduleOnRN(turn, side);
    },
  });

  const style = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.abs(drag.get()) / width) * pageSwipe.fade,
    transform: [{ translateX: drag.get() }],
  }));

  return { pan, scrolled, drag, style };
}
