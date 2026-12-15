import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { ThemedText } from '@/components/themed-text';
import { formatNumber } from '@/format';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';
import { holesOf, parOf } from '@/venue/course';
import { SKILL_LEVELS, type VenueCourse } from '@/venue/types';

import { Drift } from './course-layers';
import { PICK_COURSE as L } from './pick-course-layout';

interface CourseFactsProps {
  courses: readonly VenueCourse[];
  pos: SharedValue<number>;
  still: boolean;
  style: StyleProp<ViewStyle>;
}

/** The skill, holes and par tiles, each cross-fading with the scroll. */
export function CourseFacts({ courses, pos, still, style }: CourseFactsProps) {
  const copy = useCopy();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tiles, style]}
    >
      <Fact label={copy.pickCourse.skill} courses={courses} pos={pos} still={still}>
        {(course) => <Pips skill={course.skill} />}
      </Fact>
      <Fact label={copy.pickCourse.holes} courses={courses} pos={pos} still={still}>
        {(course) => <FactNumber value={holesOf(course)} />}
      </Fact>
      <Fact label={copy.pickCourse.par} courses={courses} pos={pos} still={still}>
        {(course) => <FactNumber value={parOf(course)} />}
      </Fact>
    </View>
  );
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
      {formatNumber(value)}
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
