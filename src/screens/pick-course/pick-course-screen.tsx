import { useMemo, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { cssGradient } from '@/components/ground';
import { GlideView, haptics } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { TitleBlock } from '@/components/screen/title-block';
import { HELP_BUTTON_LABEL, HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { ThemeProvider, useTheme } from '@/theme/theme-provider';
import { holesOf, parOf, withCourse } from '@/venue/course';
import { SKILL_LEVELS, type CourseId, type VenueCourse } from '@/venue/types';

import { HELP_COPY } from '../help-copy';
import {
  PICK_COURSE,
  islandGeometry,
  pickCourseFrame,
  snapOffset,
  type IslandGeometry,
} from './pick-course-layout';
import {
  courseAt,
  courseSaid,
  dotLook,
  groundOpacity,
  islandLook,
  playLabel,
  textLook,
} from './pick-course-view';

const L = PICK_COURSE;

export interface PickCourseScreenProps {
  courses: readonly VenueCourse[];
  /** The course in play, which the carousel opens on. */
  startId: CourseId | null;
  onBack: () => void;
  onPlay: (id: CourseId) => void;
}

/** PAR's courses as floating islands; the page's ground and everything on it follow the scroll. */
export function PickCourseScreen({ courses, startId, onBack, onPlay }: PickCourseScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const help = useHelpSheet();

  const headerBottom = useHeaderBottom();
  const buttonBottom = insets.bottom + theme.layout.buttonBottom;
  const buttonTop = height - buttonBottom - theme.layout.buttonHeight;
  const frame = pickCourseFrame(headerBottom, buttonTop);
  const count = courses.length;
  const geometry = islandGeometry(width, frame.islandHeight, count);
  const { slot } = geometry;

  const [start] = useState(() =>
    Math.max(
      0,
      courses.findIndex((c) => c.id === startId),
    ),
  );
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

  const backTint = useButtonTint(pos, courses);
  const helpTint = useButtonTint(pos, courses);
  const shown = courses[index];
  const helpVenue = useMemo(() => withCourse(theme.venue, shown.id), [shown.id, theme.venue]);

  return (
    <Screen testID="pick-course-screen">
      {courses.map((course, i) => (
        <GroundLayer
          key={course.id}
          i={i}
          pos={pos}
          ground={cssGradient(course.gradients.ground)}
        />
      ))}

      <ScreenHeader
        left={<RoundIconButton icon="back" label="Back" onPress={onBack} tint={backTint} />}
        title="Which course?"
        right={
          <RoundIconButton
            icon="question"
            label={HELP_BUTTON_LABEL}
            onPress={help.show}
            tint={helpTint}
          />
        }
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.band, { top: frame.titleTop }]}
        >
          {courses.map((course, i) => (
            <Drift key={course.id} i={i} pos={pos} still={reduceMotion} style={styles.textLayer}>
              <TitleBlock title={course.name} line={course.line} style={styles.text} />
            </Drift>
          ))}
        </View>

        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={courseSaid(shown)}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) =>
            goTo(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))
          }
          testID="course-carousel"
          style={[styles.band, { top: frame.carouselTop, height: frame.carouselHeight }]}
        >
          <Animated.ScrollView
            ref={scroller}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={slot}
            decelerationRate="fast"
            disableIntervalMomentum
            scrollEventThrottle={16}
            onScroll={onScroll}
            contentOffset={startOffset}
            contentContainerStyle={{
              width: geometry.contentWidth,
              height: frame.carouselHeight,
            }}
          >
            {courses.map((course, i) => (
              <Island
                key={course.id}
                course={course}
                i={i}
                pos={pos}
                still={reduceMotion}
                geometry={geometry}
                onPress={() => goTo(i)}
              />
            ))}
          </Animated.ScrollView>
        </View>

        <View pointerEvents="none" style={[styles.dots, { top: frame.dotsTop }]}>
          {courses.map((course, i) => (
            <Dot key={course.id} i={i} pos={pos} />
          ))}
        </View>

        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.tiles,
            {
              top: frame.tilesTop,
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
            },
          ]}
        >
          <Fact label="Skill" courses={courses} pos={pos} still={reduceMotion}>
            {(course) => <Pips skill={course.skill} />}
          </Fact>
          <Fact label="Holes" courses={courses} pos={pos} still={reduceMotion}>
            {(course) => <FactNumber value={holesOf(course)} />}
          </Fact>
          <Fact label="Par" courses={courses} pos={pos} still={reduceMotion}>
            {(course) => <FactNumber value={parOf(course)} />}
          </Fact>
        </View>

        <PrimaryButton
          label={playLabel(shown)}
          onPress={() => onPlay(courses[courseAt(pos.get(), count)].id)}
          testID="play-course-button"
          labelContent={courses.map((course, i) => (
            <Drift key={course.id} i={i} pos={pos} still={reduceMotion} style={styles.label}>
              <ThemedText variant="button" color={course.colors.ink} numberOfLines={1}>
                {playLabel(course)}
              </ThemedText>
            </Drift>
          ))}
          style={[
            styles.absolute,
            {
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
              bottom: buttonBottom,
            },
          ]}
        />
      </GlideView>

      <ThemeProvider venue={helpVenue}>
        <HelpSheet copy={HELP_COPY.pickCourse} open={help.open} onClose={help.hide} />
      </ThemeProvider>
    </Screen>
  );
}

function useButtonTint(pos: SharedValue<number>, courses: readonly VenueCourse[]) {
  const stops = courses.map((_, i) => i);
  const fills = courses.map((c) => c.colors.buttonFill);
  const edges = courses.map((c) => c.colors.buttonEdge);
  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pos.get(), stops, fills),
    borderColor: interpolateColor(pos.get(), stops, edges),
  }));
}

function GroundLayer({ i, pos, ground }: { i: number; pos: SharedValue<number>; ground: string }) {
  const style = useAnimatedStyle(() => ({ opacity: groundOpacity(i, pos.get()) }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundImage: ground }, style]}
    />
  );
}

/** One course's copy of a cross-fading part: gone half way to the next course, drifting with it. */
function Drift({
  i,
  pos,
  still,
  style,
  children,
}: {
  i: number;
  pos: SharedValue<number>;
  still: boolean;
  style: object;
  children: ReactNode;
}) {
  const look = useAnimatedStyle(() => {
    const { opacity, translateX } = textLook(i, pos.get(), still);
    return { opacity, transform: [{ translateX }] };
  });
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

function Island({
  course,
  i,
  pos,
  still,
  geometry,
  onPress,
}: {
  course: VenueCourse;
  i: number;
  pos: SharedValue<number>;
  still: boolean;
  geometry: IslandGeometry;
  onPress: () => void;
}) {
  const { shadow } = L;
  const { drift } = geometry;
  const look = useAnimatedStyle(() => {
    const { opacity, translateX, scale } = islandLook(i, pos.get(), still, drift);
    return { opacity, transform: [{ translateX }, { scale }] };
  });
  return (
    <Animated.View
      style={[
        styles.island,
        {
          left: geometry.left + snapOffset(i, geometry.slot),
          top: geometry.top,
          width: geometry.width,
          height: geometry.height,
          shadowOffset: { width: 0, height: shadow.y },
          shadowRadius: shadow.radius,
          shadowOpacity: shadow.opacity,
        },
        look,
      ]}
    >
      <Pressable onPress={onPress} accessible={false} style={styles.fill}>
        {/* Sized outright: an unsized Image takes the asset's own 500 pt width. */}
        <Image
          source={course.island}
          resizeMode="contain"
          style={[styles.absolute, geometry.art]}
        />
      </Pressable>
    </Animated.View>
  );
}

function Dot({ i, pos }: { i: number; pos: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const { width, opacity } = dotLook(i, pos.get());
    return { width, opacity };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function Fact({
  label,
  courses,
  pos,
  still,
  children,
}: {
  label: string;
  courses: readonly VenueCourse[];
  pos: SharedValue<number>;
  still: boolean;
  children: (course: VenueCourse) => ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.tile}>
      <ThemedText variant="factLabel" style={styles.factLabel}>
        {label}
      </ThemedText>
      <View style={[styles.factValue, { height: theme.text.factValue.lineHeight }]}>
        {courses.map((course, i) => (
          <Drift key={course.id} i={i} pos={pos} still={still} style={styles.label}>
            {children(course)}
          </Drift>
        ))}
      </View>
    </View>
  );
}

function FactNumber({ value }: { value: number }) {
  const theme = useTheme();
  const style = useMemo(() => centredNumberStyle(theme.text.factValue), [theme]);
  return (
    <Text allowFontScaling={false} style={[style, { color: theme.colors.text }]}>
      {String(value)}
    </Text>
  );
}

function Pips({ skill }: { skill: number }) {
  return (
    <View style={styles.pips}>
      {Array.from({ length: SKILL_LEVELS }, (_, i) => (
        <View key={i} style={[styles.pip, i < skill && styles.pipOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  fill: {
    flex: 1,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  textLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  text: {
    width: L.textWidth,
  },
  island: {
    position: 'absolute',
    shadowColor: '#000000',
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: L.dot.height,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: L.dot.gap,
  },
  dot: {
    height: L.dot.height,
    borderRadius: L.dot.height / 2,
    backgroundColor: '#FFFFFF',
  },
  tiles: {
    position: 'absolute',
    height: L.tile.height,
    flexDirection: 'row',
    gap: L.tile.gap,
  },
  tile: {
    flex: 1,
    borderRadius: L.tile.radius,
    backgroundColor: L.tile.fill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: L.tile.lineGap,
  },
  factLabel: {
    opacity: L.tile.labelOpacity,
    textAlign: 'center',
  },
  factValue: {
    alignSelf: 'stretch',
  },
  label: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pips: {
    flexDirection: 'row',
    gap: L.pip.gap,
  },
  pip: {
    width: L.pip.size,
    height: L.pip.size,
    borderRadius: L.pip.size / 2,
    borderWidth: L.pip.border,
    borderColor: '#FFFFFF',
  },
  pipOn: {
    backgroundColor: '#FFFFFF',
  },
});
