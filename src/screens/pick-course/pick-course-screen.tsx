import { useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { cssGradient } from '@/components/ground';
import { GlideView } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { TitleBlock } from '@/components/screen/title-block';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { ThemeProvider, useTheme } from '@/theme/theme-provider';
import { withCourse } from '@/venue/course';
import type { CourseId, VenueCourse } from '@/venue/types';

import { CourseFacts } from './course-facts';
import { CourseIsland } from './course-island';
import { Dot, Drift, GroundLayer, useButtonTint } from './course-layers';
import { PICK_COURSE as L, islandGeometry, pickCourseFrame } from './pick-course-layout';
import { courseAt, courseSaid } from './pick-course-view';
import { useCourseCarousel } from './use-course-carousel';

export interface PickCourseScreenProps {
  courses: readonly VenueCourse[];
  /** The course in play, which the carousel opens on. */
  startId: CourseId | null;
  onBack: () => void;
  onPlay: (id: CourseId) => void;
}

/** PAR's courses as floating islands; the page's ground and everything on it follow the scroll. */
export function PickCourseScreen({ courses, startId, onBack, onPlay }: PickCourseScreenProps) {
  const copy = useCopy();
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
  const { scroller, startOffset, onScroll, pos, index, goTo } = useCourseCarousel({
    count,
    start,
    slot,
    reduceMotion,
  });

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
        left={
          <RoundIconButton icon="back" label={copy.common.back} onPress={onBack} tint={backTint} />
        }
        title={copy.pickCourse.title}
        right={
          <RoundIconButton
            icon="question"
            label={copy.common.help}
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
              <CourseIsland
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

        <CourseFacts
          courses={courses}
          pos={pos}
          still={reduceMotion}
          style={{
            top: frame.tilesTop,
            left: theme.layout.screenInset,
            right: theme.layout.screenInset,
          }}
        />

        <PrimaryButton
          label={copy.pickCourse.play(shown.name)}
          onPress={() => onPlay(courses[courseAt(pos.get(), count)].id)}
          testID="play-course-button"
          labelContent={courses.map((course, i) => (
            <Drift key={course.id} i={i} pos={pos} still={reduceMotion} style={styles.label}>
              <ThemedText variant="button" color={course.colors.ink} numberOfLines={1}>
                {copy.pickCourse.play(course.name)}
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
        <HelpSheet copy={copy.help.pickCourse} open={help.open} onClose={help.hide} />
      </ThemeProvider>
    </Screen>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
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
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: L.dot.height,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: L.dot.gap,
  },
  label: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
