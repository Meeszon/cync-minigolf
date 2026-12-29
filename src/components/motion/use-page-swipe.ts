import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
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
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { motion } from '@/theme/motion';

import { evenWhenReduced } from './easing';
import { useGlide } from './glide-screen';
import { fadeUnder, pageUnder, rubberBand, swipeTo, type SwipeSide } from './swipe';

export interface PageSwipeOptions {
  shown: boolean;
  enabled: boolean;
  onLeft?: () => void;
  onRight?: () => void;
  fromEdge: boolean;
  step: number;
  sidewaysScroll: boolean;
}

const { pageSwipe, glide: glideTimes } = motion;

// Safari's own back and forward swipes start at the sides of the window.
const BETWEEN_EDGES =
  Platform.OS === 'web' ? { left: -pageSwipe.edge, right: -pageSwipe.edge } : undefined;
const AT_EDGE = { left: 0, width: pageSwipe.edge };
const NEVER = 100_000;
const STEP_GONE_AFTER = glideTimes.out + 60;

export function usePageSwipe({
  shown,
  enabled,
  onLeft,
  onRight,
  fromEdge,
  step,
  sidewaysScroll,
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
  const dragged = useSharedValue(0);
  const active = useDerivedValue(() => on.get() && !scrolled.get());
  const left = !!onLeft;
  const right = !!onRight;

  const latest = useRef({ shown, onLeft, onRight, glide, step });
  useLayoutEffect(() => {
    latest.current = { shown, onLeft, onRight, glide, step };
  });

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
  const goOnOut = useCallback(
    (velocity: number) => {
      'worklet';
      spent.set(true);
      if (reduceMotion) return;
      const speed = Math.max(velocity, pageSwipe.stepOut);
      drag.set(withDecay({ ...evenWhenReduced, velocity: speed, clamp: [0, width] }));
    },
    [drag, reduceMotion, spent, width],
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
  const wait = useCallback((ms: number, then: () => void) => {
    if (check.current) clearTimeout(check.current);
    check.current = setTimeout(then, ms);
  }, []);

  const lastStep = useRef(step);
  useEffect(() => {
    const from = lastStep.current;
    lastStep.current = step;
    if (step >= from) return;
    // The back button can take a step out from under the finger, which then goes on out too.
    scheduleOnUI(() => {
      'worklet';
      dragging.set(false);
      if (spent.get() || dragged.get() !== from || drag.get() <= 0) return;
      cancelAnimation(drag);
      goOnOut(0);
    });
    wait(STEP_GONE_AFTER, () =>
      scheduleOnUI(() => {
        'worklet';
        if (spent.get()) reset();
      }),
    );
  }, [drag, dragged, dragging, goOnOut, reset, spent, step, wait]);
  useEffect(() => on.set(shown && enabled), [enabled, on, shown]);

  const turn = useCallback(
    (side: SwipeSide, from: number) => {
      const now = latest.current;
      if (now.step < from) return;
      const open = side === 'left' ? now.onLeft : now.onRight;
      if (!open || !now.shown || now.glide?.isAway()) {
        settle(0);
        return;
      }
      open();
      wait(pageSwipe.refusedAfter, () => {
        const { shown: stillShown, glide: page, step: stillAt } = latest.current;
        if (stillShown && !page?.isAway() && stillAt >= from) settle(0);
      });
    },
    [settle, wait],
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
    onActivate: (e) => {
      'worklet';
      if (spent.get()) return;
      cancelAnimation(drag);
      dragged.set(step);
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
      if (!dragging.get()) return;
      dragging.set(false);
      const x = pulled.get();
      const velocity = e.velocityX;
      const side = e.canceled ? null : swipeTo({ x, velocity, width, left, right }, pageSwipe);
      if (!side) {
        settle(e.canceled || !pageUnder(x, { left, right }) ? 0 : velocity);
        return;
      }
      if (dragged.get() > 0) {
        goOnOut(velocity);
      } else {
        spent.set(true);
        if (!reduceMotion && velocity * x > 0) {
          drag.set(withDecay({ ...evenWhenReduced, velocity, clamp: [-width, width] }));
        }
      }
      scheduleOnRN(turn, side, dragged.get());
    },
  });

  const style = useAnimatedStyle(() => {
    const x = dragged.get() === 0 ? drag.get() : 0;
    return { opacity: fadeUnder(x, width, pageSwipe.fade), transform: [{ translateX: x }] };
  });

  return { pan, scrolled, drag, dragged, style };
}
