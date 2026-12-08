import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { GlideView, bezier, haptics } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { SHARE } from './share-layout';
import { cardSaid, type CardIndex } from './share-view';

const C = SHARE.card;
const LAST = 2;

interface CardCarouselProps {
  cards: readonly ReactNode[];
  reduceMotion: boolean;
  /** The card nearest the centre, live while dragging. */
  onShown: (index: CardIndex) => void;
  /** The card the carousel settles on. */
  onIndex: (index: CardIndex) => void;
  /** A tap on the centred card, `y` in the card's own points. */
  onCardTap: (index: CardIndex, y: number) => void;
}

/** One position drives every card, so a drag, the settle and the dots never disagree. */
export function CardCarousel({
  cards,
  reduceMotion,
  onShown,
  onIndex,
  onCardTap,
}: CardCarouselProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const [heights, setHeights] = useState<number[]>([0, 0, 0]);
  const [index, setIndex] = useState<CardIndex>(0);
  const pos = useSharedValue(0);
  const target = useSharedValue(0);
  const start = useSharedValue(0);
  const landed = useSharedValue(0);

  const centreY = (height - SHARE.dotsRoom) / 2;
  const tallest = Math.max(...heights);
  const dotsTop = centreY + Math.min(300, Math.round((tallest * C.scale) / 2 + SHARE.dotsGap));

  const settle = (to: number, velocity: number) => {
    'worklet';
    target.set(to);
    pos.set(reduceMotion ? to : withSpring(to, { ...SHARE.swipe.spring, velocity }));
  };

  useEffect(() => onIndex(index), [index, onIndex]);

  useAnimatedReaction(
    () => target.get(),
    (now, before) => {
      if (now !== before) scheduleOnRN(setIndex, now as CardIndex);
    },
  );
  // Ticks as the spring brings a new card home, not when the finger lets go.
  useAnimatedReaction(
    () => (Math.abs(pos.get() - target.get()) < 0.05 ? target.get() : landed.get()),
    (now) => {
      if (now === landed.get()) return;
      landed.set(now);
      scheduleOnRN(haptics.tick);
    },
  );
  useAnimatedReaction(
    () => Math.round(Math.max(0, Math.min(LAST, pos.get()))),
    (now, before) => {
      if (now !== before) scheduleOnRN(onShown, now as CardIndex);
    },
  );

  const tapAt = (x: number, y: number) => {
    const at = target.get();
    const tapped = Math.max(0, Math.min(LAST, at + Math.round((x - width / 2) / C.step)));
    if (tapped !== at) return settle(tapped, 0);
    const top = centreY - (heights[at] * C.scale) / 2;
    onCardTap(at as CardIndex, (y - top) / C.scale);
  };

  const { slop, rubber, distance, flick } = SHARE.swipe;
  const pan = usePanGesture({
    activeOffsetX: [-slop, slop],
    failOffsetY: [-slop, slop],
    onActivate: () => {
      'worklet';
      cancelAnimation(pos);
      start.set(pos.get());
    },
    onUpdate: (e) => {
      'worklet';
      let p = start.get() - e.translationX / C.step;
      if (p < 0) p *= rubber;
      else if (p > LAST) p = LAST + (p - LAST) * rubber;
      pos.set(p);
    },
    onDeactivate: (e) => {
      'worklet';
      const at = target.get();
      if (e.canceled) return settle(at, 0);
      const vx = e.velocityX / 1000;
      let to = at;
      if (e.translationX < -C.step * distance || vx < -flick) to = at + 1;
      else if (e.translationX > C.step * distance || vx > flick) to = at - 1;
      settle(Math.max(0, Math.min(LAST, to)), -e.velocityX / C.step);
    },
  });
  const tap = useTapGesture({
    maxDeltaX: slop,
    maxDeltaY: slop,
    onActivate: (e) => {
      'worklet';
      scheduleOnRN(tapAt, e.x, e.y);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const lay = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    const { glide, easing } = theme.motion;
    lay.set(
      withDelay(
        glide.gap,
        withTiming(1, { duration: SHARE.layDown.duration, easing: bezier(easing.out) }),
      ),
    );
    // Once, as the page comes in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const step = (by: 1 | -1) => settle(Math.max(0, Math.min(LAST, index + by)), 0);

  return (
    <View
      testID="share-cards"
      style={styles.fill}
      onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}
    >
      {height > 0 ? (
        <>
          <GestureDetector gesture={gesture}>
            <GlideView
              style={styles.fill}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={cardSaid(index)}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
            >
              {cards.map((card, i) => (
                <Slide
                  key={i}
                  i={i}
                  pos={pos}
                  lay={i === 0 ? lay : null}
                  left={(width - C.width) / 2}
                  top={centreY - C.slot / 2}
                  onHeight={(h) =>
                    setHeights((was) => (was[i] === h ? was : was.map((v, j) => (j === i ? h : v))))
                  }
                >
                  {card}
                </Slide>
              ))}
            </GlideView>
          </GestureDetector>
          <GlideView k={0.66} style={[styles.dots, { top: dotsTop }]}>
            {cards.map((_, i) => (
              <Dot key={i} i={i} pos={pos} selected={i === index} onPress={() => settle(i, 0)} />
            ))}
          </GlideView>
        </>
      ) : null}
    </View>
  );
}

function Slide({
  i,
  pos,
  lay,
  left,
  top,
  onHeight,
  children,
}: {
  i: number;
  pos: SharedValue<number>;
  lay: SharedValue<number> | null;
  left: number;
  top: number;
  onHeight: (h: number) => void;
  children: ReactNode;
}) {
  const tilt = C.tilt[i] ?? 0;
  const slide = useAnimatedStyle(() => {
    const p = pos.get();
    const d = Math.min(Math.abs(i - p), 1);
    return {
      transform: [
        { translateX: (i - p) * C.step },
        { scale: C.scale * (1 - C.sideShrink * d) },
        { rotate: `${tilt * (1 - d)}deg` },
      ],
    };
  });
  const dim = useAnimatedStyle(() => ({
    opacity: C.sideDim * Math.min(Math.abs(i - pos.get()), 1),
  }));
  const L = SHARE.layDown;
  const laid = useAnimatedStyle(() => {
    const l = lay ? lay.get() : 1;
    return {
      transform: [
        { translateY: L.from * (1 - l) },
        { rotate: `${L.tilt * (1 - l)}deg` },
        { scale: L.scale + (1 - L.scale) * l },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.slide, { left, top, width: C.width, height: C.slot }, slide]}
      pointerEvents="box-none"
    >
      <Animated.View
        style={laid}
        onLayout={(e) => onHeight(Math.round(e.nativeEvent.layout.height))}
      >
        {children}
        <Animated.View pointerEvents="none" style={[styles.dim, dim]} />
      </Animated.View>
    </Animated.View>
  );
}

function Dot({
  i,
  pos,
  selected,
  onPress,
}: {
  i: number;
  pos: SharedValue<number>;
  selected: boolean;
  onPress: () => void;
}) {
  const D = SHARE.dot;
  const style = useAnimatedStyle(() => ({
    opacity: D.off + (1 - D.off) * Math.max(0, 1 - Math.abs(i - pos.get())),
  }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={`Card ${i + 1} of ${LAST + 1}`}
      accessibilityState={{ selected }}
      style={[styles.dotHit, { width: D.hit, height: D.hit }]}
    >
      <Animated.View
        style={[{ width: D.size, height: D.size, borderRadius: D.size / 2 }, styles.dot, style]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  slide: {
    position: 'absolute',
    justifyContent: 'center',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
    borderRadius: SHARE.paper.radiusBottom,
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: SHARE.dot.hit,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SHARE.dot.gap,
  },
  dotHit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    backgroundColor: '#FFFFFF',
  },
});
