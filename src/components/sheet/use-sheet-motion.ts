import { useCallback, useEffect, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';
import { closesWhenLetGo, draggedTo, scrimAt, type Grab } from './sheet-drag';
import { sheetLayout } from './sheet-layout';

const { slop, still, back, away } = sheetLayout.drag;

interface SheetMotionProps {
  open: boolean;
  onClose: () => void;
  lift?: SharedValue<number>;
  screenHeight: number;
}

export function useSheetMotion({ open, onClose, lift, screenHeight }: SheetMotionProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const timing = theme.motion.sheet;
  const p = useSharedValue(0);
  const scrim = useSharedValue(0);
  const cardHeight = useSharedValue(screenHeight);
  const catchable = useSharedValue(false);
  const dragging = useSharedValue(false);
  const from = useSharedValue(0);
  const movedAt = useSharedValue(0);
  const grab = useSharedValue<Grab | null>(null);
  // Under Reduce Motion the card fades, until a finger moves it.
  const slides = useSharedValue(!reduceMotion);
  const heldByList = useSharedValue(false);
  const dragged = useSharedValue(false);
  const [asked, setAsked] = useState(0);
  const answered = useRef(0);
  const leaving = useRef(false);
  const latestOnClose = useRef(onClose);

  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  const settle = useCallback(
    (to: 0 | 1, velocity: number) => {
      'worklet';
      const spring =
        to === 0 ? away : { ...back, dampingRatio: reduceMotion ? 1 : back.dampingRatio };
      p.set(
        withSpring(to, { ...evenWhenReduced, ...spring, velocity }, (finished) => {
          if (finished) slides.set(!reduceMotion);
        }),
      );
    },
    [p, reduceMotion, slides],
  );

  useEffect(() => {
    catchable.set(open);
    // The finger's own spring is already taking the card away.
    if (!open && leaving.current) return;
    leaving.current = false;
    dragging.set(false);
    grab.set(null);
    const easing = bezier(theme.motion.easing.sheet);
    const fade = bezier(theme.motion.cssEaseOut);
    const duration = reduceMotion ? theme.motion.reducedFade : open ? timing.in : timing.out;
    p.set(
      withTiming(open ? 1 : 0, { ...evenWhenReduced, duration, easing }, (finished) => {
        if (finished) slides.set(!reduceMotion);
      }),
    );
    scrim.set(
      withTiming(open ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : open ? timing.scrimIn : timing.scrimOut,
        easing: fade,
      }),
    );
  }, [catchable, dragging, grab, open, p, reduceMotion, scrim, slides, theme.motion, timing]);

  // Still open in the render after asking: the sheet refused to close (a payment under way).
  useEffect(() => {
    if (asked === answered.current) return;
    answered.current = asked;
    if (!open) return;
    leaving.current = false;
    catchable.set(true);
    settle(1, 0);
  }, [asked, catchable, open, settle]);

  const askToClose = useCallback(() => {
    leaving.current = true;
    setAsked((n) => n + 1);
    latestOnClose.current();
  }, []);

  useAnimatedReaction(
    () => p.get(),
    (now) => {
      const held = grab.get();
      if (held) scrim.set(scrimAt(now, held));
    },
  );

  const travel = () => {
    'worklet';
    return cardHeight.get() + sheetLayout.hiddenExtra + (lift ? lift.get() : 0);
  };

  const pan = usePanGesture({
    testID: 'sheet-drag',
    activeOffsetY: slop,
    failOffsetY: -slop,
    failOffsetX: [-slop, slop],
    onTouchesMove: (e) => {
      'worklet';
      if (heldByList.get() && !dragging.get()) GestureStateManager.fail(e.handlerTag);
    },
    onActivate: (e) => {
      'worklet';
      if (!catchable.get() || heldByList.get()) return;
      cancelAnimation(p);
      cancelAnimation(scrim);
      if (!slides.get()) {
        slides.set(true);
        p.set(1);
        scrim.set(1);
      }
      grab.set({ p: p.get(), scrim: scrim.get() });
      from.set(p.get() + e.translationY / travel());
      movedAt.set(performance.now());
      dragging.set(true);
      dragged.set(true);
    },
    onUpdate: (e) => {
      'worklet';
      if (!dragging.get()) return;
      movedAt.set(performance.now());
      p.set(draggedTo(from.get(), e.translationY, travel()));
    },
    onDeactivate: (e) => {
      'worklet';
      if (!dragging.get()) return;
      dragging.set(false);
      const velocity = e.canceled || performance.now() - movedAt.get() > still ? 0 : e.velocityY;
      const pulled = (1 - p.get()) * travel();
      const closes =
        !e.canceled && closesWhenLetGo({ pulled, cardHeight: cardHeight.get(), velocity });
      settle(closes ? 0 : 1, -velocity / travel());
      if (!closes) return;
      catchable.set(false);
      scheduleOnRN(askToClose);
    },
    onFinalize: () => {
      'worklet';
      heldByList.set(false);
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const raised = lift ? lift.get() * p.get() : 0;
    if (!slides.get()) return { opacity: p.get(), transform: [{ translateY: -raised }] };
    const hidden = cardHeight.get() + sheetLayout.hiddenExtra;
    return {
      opacity: p.get() > 0 ? 1 : 0,
      transform: [{ translateY: (1 - p.get()) * hidden - raised }],
    };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  const onLayout = (event: LayoutChangeEvent) => cardHeight.set(event.nativeEvent.layout.height);

  return { pan, heldByList, dragged, cardStyle, scrimStyle, onLayout };
}
