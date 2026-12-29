import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { ScreenHeader } from '@/components/screen/screen-header';
import type { GlideDirection } from '@/components/motion';
import { VenueBadge } from '@/components/venue-badge';

export interface HeaderCourse {
  name: string;
  dir: GlideDirection;
  open: boolean;
  onTitle: () => void;
  onButton: () => void;
}

interface StatsHeaderProps {
  course?: HeaderCourse;
  titleRef: RefObject<HostInstance | null>;
  buttonRef: RefObject<HostInstance | null>;
  onHelp: () => void;
}

export function StatsHeader({ course, titleRef, buttonRef, onHelp }: StatsHeaderProps) {
  const copy = useCopy();
  return (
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
  );
}
