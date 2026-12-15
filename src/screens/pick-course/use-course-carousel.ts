import { useState } from 'react';
import type Animated from 'react-native-reanimated';
import {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '@/components/motion';

import { snapOffset } from './pick-course-layout';
import { courseAt } from './pick-course-view';

interface CourseCarouselInput {
  count: number;
  /** The index the carousel opens on. */
  start: number;
  slot: number;
  reduceMotion: boolean;
}

/** The islands' pager: where it is (`pos`, in slots), the course at rest, and stepping to one. */
export function useCourseCarousel({ count, start, slot, reduceMotion }: CourseCarouselInput) {
  const [startOffset] = useState(() => ({ x: snapOffset(start, slot), y: 0 }));
  const [index, setIndex] = useState(start);
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(snapOffset(start, slot));
  const pos = useDerivedValue(() => x.get() / slot);
  const dragging = useSharedValue(false);
  const coasting = useSharedValue(false);
  const landed = useSharedValue(start);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => x.set(e.contentOffset.x),
    onBeginDrag: () => dragging.set(true),
    onEndDrag: () => dragging.set(false),
    onMomentumBegin: () => coasting.set(true),
    onMomentumEnd: () => coasting.set(false),
  });

  const land = (i: number) => {
    setIndex(i);
    haptics.tick();
  };
  // Ticks as a course comes to rest in the centre, not as the finger lets go.
  useAnimatedReaction(
    () => {
      if (dragging.get() || coasting.get()) return -1;
      const p = pos.get();
      return Math.abs(p - Math.round(p)) < 0.01 ? courseAt(p, count) : -1;
    },
    (i) => {
      if (i < 0 || i === landed.get()) return;
      landed.set(i);
      scheduleOnRN(land, i);
    },
  );

  const goTo = (i: number) => {
    if (i < 0 || i >= count || i === landed.get()) return;
    if (reduceMotion) x.set(snapOffset(i, slot));
    scroller.current?.scrollTo({ x: snapOffset(i, slot), animated: !reduceMotion });
  };

  return { scroller, startOffset, onScroll, pos, index, goTo };
}
