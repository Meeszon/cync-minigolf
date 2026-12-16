import type { RefObject } from 'react';
import { StyleSheet, type HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import type { GlideDirection } from '@/components/motion';
import { VenueBadge } from '@/components/venue-badge';
import { useTheme } from '@/theme/theme-provider';

import { statsLayout } from './stats-layout';

export interface HeaderCourse {
  name: string;
  dir: GlideDirection;
  open: boolean;
  onTitle: () => void;
  onButton: () => void;
}

interface StatsHeaderProps {
  scrollY: SharedValue<number>;
  course?: HeaderCourse;
  titleRef: RefObject<HostInstance | null>;
  buttonRef: RefObject<HostInstance | null>;
  onHelp: () => void;
}

// OPEN: Stats header buttons
export function StatsHeader({ scrollY, course, titleRef, buttonRef, onHelp }: StatsHeaderProps) {
  const copy = useCopy();
  const theme = useTheme();
  const headerBottom = useHeaderBottom();
  const top = headerBottom - theme.layout.iconButtonSize;
  const middle = top + theme.layout.iconButtonSize / 2;
  const gone = statsLayout.headerGone;
  const follow = useAnimatedStyle(() => {
    const y = Math.min(gone, scrollY.get());
    return {
      opacity: Math.min(1, Math.max(0, (middle - y) / top)),
      transform: [{ translateY: -y }],
    };
  });
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.layer, follow]}>
      <ScreenHeader
        left={
          course ? (
            <RoundIconButton
              ref={buttonRef}
              icon="course"
              label={copy.stats.changeCourseShort}
              expanded={course.open}
              onPress={course.onButton}
            />
          ) : (
            <VenueBadge />
          )
        }
        title={course?.name ?? copy.stats.title}
        titleDir={course?.dir}
        chevron={course !== undefined}
        open={course?.open}
        onTitlePress={course?.onTitle}
        titleRef={titleRef}
        titleAccessibilityLabel={course && copy.stats.changeCourse(course.name)}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    zIndex: 3,
  },
});
