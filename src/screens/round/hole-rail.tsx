import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type EntryExitAnimationFunction,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced, railTick } from '@/components/motion';
import { MaskedView } from '@/components/scores/score-grid-mask';
import { ThemedText } from '@/components/themed-text';
import { motion } from '@/theme/motion';
import { useTheme } from '@/theme/theme-provider';

import { FIX_COPY } from './fix-copy';
import { railFade, railNearest, railRestingAt } from './hole-rail-frame';
import type { FixCaption, FixCard } from './fix-view';

interface HoleRailProps {
  shown: boolean;
  /** Read when `shown` changes: no motion, as the hole view is out of sight. */
  instant: boolean;
  /** The band it is centred in. */
  top: number;
  bottom: number;
  cards: readonly FixCard[];
  /** The centred hole. */
  hole: number;
  caption: FixCaption;
  onGoTo: (hole: number) => void;
}

/** The hole picker in the dial's place: played holes coast and snap to the centre, a tick each. */
export const HoleRail = memo(function HoleRail({
  shown,
  instant,
  top,
  bottom,
  cards,
  hole,
  caption,
  onGoTo,
}: HoleRailProps) {
  const theme = useTheme();
  const rail = theme.fix.rail;
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const reachable = cards.filter((c) => c.reachable).length;
  const index = Math.max(
    0,
    cards.findIndex((c) => c.hole === hole),
  );
  const side = width / 2 - rail.slot / 2;
  const railHeight = rail.pad * 2 + rail.slotHeight;

  const scroller = useAnimatedRef<Animated.ScrollView>();
  const [startOffset] = useState(() => ({ x: index * rail.slot, y: 0 }));
  const x = useSharedValue(index * rail.slot);
  const dragging = useSharedValue(false);
  const coasting = useSharedValue(false);
  /** A tapped card the rail is gliding to; the cards it passes are not landings. */
  const aimed = useSharedValue(-1);
  const landed = useSharedValue(index);
  /** The card nearest the centre: white, ticked and captioned live; the list follows on landing. */
  const near = useSharedValue(index);
  /** Colours switch without the cross-fade and with no tick, as on opening. */
  const instantColour = useSharedValue(false);

  const latest = useRef({ cards, onGoTo, shown });
  useEffect(() => {
    latest.current = { cards, onGoTo, shown };
  });
  const land = (i: number) => {
    const { cards, onGoTo, shown } = latest.current;
    const card = cards[i];
    if (shown && card) onGoTo(card.hole);
  };
  const pass = () => {
    if (latest.current.shown) railTick();
  };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => x.set(e.contentOffset.x),
    onBeginDrag: () => {
      dragging.set(true);
      aimed.set(-1);
      instantColour.set(false);
    },
    onEndDrag: () => dragging.set(false),
    onMomentumBegin: () => coasting.set(true),
    onMomentumEnd: () => coasting.set(false),
  });
  const { slot, nearSlack } = rail;
  useAnimatedReaction(
    () => railNearest(x.get(), slot, reachable, near.get(), nearSlack),
    (i) => {
      if (i === near.get()) return;
      near.set(i);
      if (!instantColour.get()) scheduleOnRN(pass);
    },
  );
  useAnimatedReaction(
    () => (dragging.get() || coasting.get() ? -1 : railRestingAt(x.get(), slot, reachable)),
    (i) => {
      if (i < 0 || i === landed.get()) return;
      const aim = aimed.get();
      if (aim >= 0 && i !== aim) return;
      aimed.set(-1);
      landed.set(i);
      scheduleOnRN(land, i);
    },
  );

  const scrollTo = (i: number, animated: boolean) => {
    if (!animated) x.set(i * slot);
    scroller.current?.scrollTo({ x: i * slot, animated });
  };

  // Centred on the open hole without motion; after that it follows a hole set from elsewhere.
  const wasShown = useRef(shown);
  useEffect(() => {
    const opening = shown && !wasShown.current;
    wasShown.current = shown;
    if (!shown || (!opening && index === landed.get())) return;
    landed.set(index);
    aimed.set(index);
    instantColour.set(opening);
    dragging.set(false);
    coasting.set(false);
    scrollTo(index, !opening && !reduceMotion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, index]);

  const pick = (i: number) => {
    if (i === landed.get()) return;
    aimed.set(i);
    instantColour.set(false);
    scrollTo(i, !reduceMotion);
  };
  const stepBy = (by: 1 | -1) => {
    const i = landed.get() + by;
    if (i >= 0 && i < reachable) pick(i);
  };

  const opacity = useSharedValue(shown ? 1 : 0);
  const scale = useSharedValue(1);
  const lift = useSharedValue(0);
  useEffect(() => {
    const { holePicker: hp, easing, cssEaseOut, reducedFade } = theme.motion;
    if (instant) {
      opacity.set(shown ? 1 : 0);
      scale.set(1);
      lift.set(0);
      return;
    }
    if (shown) {
      const curve = {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : hp.railIn,
        easing: bezier(easing.out),
      };
      if (opacity.get() < 0.01) {
        scale.set(reduceMotion ? 1 : hp.railScaleIn);
        lift.set(reduceMotion ? 0 : hp.railFrom);
      }
      opacity.set(withTiming(1, curve));
      scale.set(withTiming(1, curve));
      lift.set(withTiming(0, curve));
    } else {
      const curve = {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : hp.railOut,
        easing: bezier(cssEaseOut),
      };
      opacity.set(withTiming(0, curve));
      if (!reduceMotion) scale.set(withTiming(hp.railScaleOut, curve));
    }
    // `instant` is read when `shown` changes; it starts nothing by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  const wrapper = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: lift.get() }, { scale: scale.get() }],
  }));

  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.band, { top, height: Math.max(0, bottom - top) }, wrapper]}
    >
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={FIX_COPY.rail(hole)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => stepBy(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={{ height: railHeight }}
      >
        <MaskedView style={StyleSheet.absoluteFill} maskElement={<View style={styles.mask} />}>
          <Animated.ScrollView
            ref={scroller}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={slot}
            decelerationRate={theme.motion.holePicker.deceleration}
            scrollEventThrottle={16}
            onScroll={onScroll}
            contentOffset={startOffset}
            contentContainerStyle={{ width: width - slot + reachable * slot, height: railHeight }}
          >
            {cards.map((card, i) => (
              <RailCard
                key={card.hole}
                card={card}
                i={i}
                x={x}
                near={near}
                centred={i === index}
                instantColour={instantColour}
                left={side + i * slot}
                still={reduceMotion}
                onPress={card.reachable ? () => pick(i) : undefined}
              />
            ))}
          </Animated.ScrollView>
        </MaskedView>
        <Svg
          width={rail.triangleWidth}
          height={rail.triangleHeight}
          viewBox={`0 0 ${rail.triangleWidth} ${rail.triangleHeight}`}
          pointerEvents="none"
          style={[
            styles.triangle,
            { top: rail.triangleTop, left: (width - rail.triangleWidth) / 2 },
          ]}
        >
          <Path
            d={`M0 0H${rail.triangleWidth}L${rail.triangleWidth / 2} ${rail.triangleHeight}Z`}
            fill={theme.colors.text}
            opacity={rail.triangleOpacity}
          />
        </Svg>
      </View>
      <RailCaption cards={cards} landed={caption} index={index} near={near} />
    </Animated.View>
  );
});

const RailCard = memo(function RailCard({
  card,
  i,
  x,
  near,
  centred,
  instantColour,
  left,
  still,
  onPress,
}: {
  card: FixCard;
  i: number;
  x: SharedValue<number>;
  near: SharedValue<number>;
  /** Read once, for the colour it starts in. */
  centred: boolean;
  instantColour: SharedValue<boolean>;
  left: number;
  still: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const rail = theme.fix.rail;
  const number = useMemo(() => railNumberStyle(theme.text.railNumber), [theme]);
  const { slot } = rail;
  const fills = [theme.colors.stepperFill, theme.colors.primaryFill];
  const inks = [theme.colors.text, theme.colors.ink];
  const reachable = card.reachable;
  const later = theme.colors.placeholder;
  const curve = useMemo(
    () => ({
      ...evenWhenReduced,
      duration: theme.motion.holePicker.colour,
      easing: bezier(theme.motion.cssEaseOut),
    }),
    [theme],
  );

  const lit = useSharedValue(centred ? 1 : 0);
  useAnimatedReaction(
    () => near.get() === i,
    (on, was) => {
      if (was === null || on === was) return;
      lit.set(instantColour.get() ? Number(on) : withTiming(Number(on), curve));
    },
  );

  const frame = useAnimatedStyle(() => {
    const f = railFade(i * slot - x.get(), rail, still);
    return { opacity: f.opacity, transform: [{ scale: f.scale }] };
  });
  const fill = useAnimatedStyle(() =>
    reachable ? { backgroundColor: interpolateColor(lit.get(), [0, 1], fills) } : {},
  );
  const ink = useAnimatedStyle(() =>
    reachable ? { color: interpolateColor(lit.get(), [0, 1], inks) } : {},
  );
  const dot = useAnimatedStyle(() =>
    reachable ? { backgroundColor: interpolateColor(lit.get(), [0, 1], inks) } : {},
  );

  return (
    <View style={[styles.slot, { left, top: rail.pad, width: slot, height: rail.slotHeight }]}>
      <Pressable disabled={!onPress} onPress={onPress} accessible={false}>
        <Animated.View
          style={[
            styles.card,
            {
              width: rail.card,
              height: rail.cardHeight,
              borderRadius: rail.radius,
              gap: rail.gap,
            },
            reachable ? null : { borderWidth: rail.ring, borderColor: theme.colors.cardRing },
            fill,
            frame,
          ]}
        >
          <View style={[styles.centre, { height: rail.numberHeight }]}>
            <Animated.Text
              allowFontScaling={false}
              style={[number, { color: reachable ? theme.colors.text : later }, ink]}
            >
              {String(card.hole)}
            </Animated.Text>
          </View>
          <View style={[styles.centre, { height: card.now ? rail.tagHeight : 0 }]}>
            {card.now ? (
              <Animated.Text
                allowFontScaling={false}
                style={[
                  theme.text.railTag,
                  styles.tag,
                  { color: theme.colors.text, opacity: rail.tagOpacity },
                  ink,
                ]}
              >
                {FIX_COPY.now}
              </Animated.Text>
            ) : null}
          </View>
          {card.fixed ? (
            <Animated.View
              style={[
                styles.dot,
                {
                  top: rail.dotInset,
                  right: rail.dotInset,
                  width: theme.fix.dot,
                  height: theme.fix.dot,
                  borderRadius: theme.fix.dot / 2,
                  backgroundColor: reachable ? theme.colors.text : later,
                },
                dot,
              ]}
            />
          ) : null}
        </Animated.View>
      </Pressable>
    </View>
  );
});

/**
 * No lineHeight and no offset: the font's own line box centred in the 30 pt line is where a
 * browser puts a line-height 1 number, in every venue font.
 */
function railNumberStyle({ fontFamily, fontSize, fontWeight }: TextStyle): TextStyle {
  return {
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing: 0,
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  };
}

function captionIn(duration: number, from: number): EntryExitAnimationFunction {
  const easing = bezier(motion.easing.out);
  return () => {
    'worklet';
    const curve = { ...evenWhenReduced, duration, easing };
    return {
      initialValues: { opacity: 0, transform: [{ translateY: from }] },
      animations: {
        opacity: withTiming(1, curve),
        transform: [{ translateY: withTiming(0, curve) }],
      },
    };
  };
}

function captionOut(duration: number, to: number): EntryExitAnimationFunction {
  const easing = bezier(motion.cssEaseOut);
  return () => {
    'worklet';
    const curve = { ...evenWhenReduced, duration, easing };
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withTiming(0, curve),
        transform: [{ translateY: withTiming(to, curve) }],
      },
    };
  };
}

/** The centred card's caption, live with the white; the old one fades out as the new one comes. */
function RailCaption({
  cards,
  landed,
  index,
  near,
}: {
  cards: readonly FixCard[];
  /** The landed hole's, until the rail moves. */
  landed: FixCaption;
  index: number;
  near: SharedValue<number>;
}) {
  const theme = useTheme();
  const { rail } = theme.fix;
  const reduceMotion = useReducedMotion();
  const color = theme.colors.textSecondary;
  const [live, setLive] = useState(index);
  useAnimatedReaction(
    () => near.get(),
    (i, was) => {
      if (was !== null && i !== was) scheduleOnRN(setLive, i);
    },
  );
  const caption = cards[live]?.caption ?? landed;

  const { caption: inMs, captionOut: outMs, captionDrift } = theme.motion.holePicker;
  const drift = reduceMotion ? 0 : captionDrift;
  const [entering, exiting] = useMemo(
    () => [captionIn(inMs, drift), captionOut(outMs, -drift)],
    [inMs, outMs, drift],
  );

  const line =
    caption === 'changed' ? (
      <View style={styles.inline}>
        <ThemedText variant="intro" color={color}>
          {`${FIX_COPY.putBack[0]} `}
        </ThemedText>
        <Icon name="undo" size={rail.captionIcon} color={color} />
        <ThemedText variant="intro" color={color}>
          {` ${FIX_COPY.putBack[1]}`}
        </ThemedText>
      </View>
    ) : (
      <ThemedText variant="intro" color={color} style={styles.centreText}>
        {caption === 'swipeBack' ? (
          <>
            <Text style={theme.text.introBold}>{FIX_COPY.swipeBack[0]}</Text>
            {` ${FIX_COPY.swipeBack[1]}`}
          </>
        ) : (
          FIX_COPY.useSteppers
        )}
      </ThemedText>
    );

  return (
    <LayoutAnimationConfig skipEntering>
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.caption,
          { minHeight: rail.captionHeight, paddingHorizontal: rail.captionInset },
        ]}
      >
        <Animated.View key={caption} entering={entering} exiting={exiting}>
          {line}
        </Animated.View>
      </View>
    </LayoutAnimationConfig>
  );
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  mask: {
    flex: 1,
    backgroundImage: 'linear-gradient(90deg, transparent, black 22%, black 78%, transparent)',
  },
  triangle: {
    position: 'absolute',
  },
  slot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    textAlign: 'center',
  },
  dot: {
    position: 'absolute',
  },
  caption: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centreText: {
    textAlign: 'center',
  },
});
