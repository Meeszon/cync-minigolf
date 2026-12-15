import { useCopy } from '@/copy';
import { Icon } from '@/components/icon';
import { ChoiceRow } from '@/components/sheet/choice-row';
import { Sheet } from '@/components/sheet/sheet';
import { QuietButton, SheetBox, SheetStack } from '@/components/sheet/sheet-parts';
import type { CourseId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { statsCopy } from './stats-copy';
import type { CourseChoice } from './stats-course';
import { statsLayout } from './stats-layout';

interface CoursePickerProps {
  open: boolean;
  courses: readonly CourseChoice[];
  current?: CourseId;
  onPick: (course: CourseId) => void;
  onClose: () => void;
}

// OPEN: Stats course picker
/** What the title and the venue's mark open where the venue has several courses. */
export function CoursePicker({ open, courses, current, onPick, onClose }: CoursePickerProps) {
  const copy = useCopy();
  const theme = useTheme();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={statsCopy.coursePicker}>
      <SheetStack title={statsCopy.coursePicker}>
        <SheetBox rows>
          {courses.map((course) => (
            <ChoiceRow
              key={course.id}
              mark={<Icon name="flag" size={statsLayout.courseFlag} color={theme.colors.ink} />}
              title={course.name}
              line={course.line}
              height={statsLayout.courseRow}
              selected={course.id === current}
              onPress={() => onPick(course.id)}
            />
          ))}
        </SheetBox>
        <QuietButton label={copy.common.cancel} onPress={onClose} />
      </SheetStack>
    </Sheet>
  );
}
