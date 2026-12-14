import type { CourseId } from '@/domain';
import { useRound } from '@/round/app-round';
import type { SensorEvent } from '@/round/simulator';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { courseTeeEvents } from './dev-actions';
import { DevSegmented } from './dev-ui';
import { useSimulator } from './use-simulator';

/** PAR: a ball on one course's tee or the other's. Nothing where the venue has one course. */
export function CourseTee({
  compact = false,
  onTee,
}: {
  compact?: boolean;
  onTee: (events: readonly SensorEvent[]) => void;
}) {
  const round = useRound((s) => s.round);
  const { courses } = venues[useVenueStore((s) => s.venueId)];
  const sim = useSimulator();
  if (!round?.courses?.length || !courses) return null;
  const options = courses
    .filter((c) => round.courses?.some((played) => played.id === c.id))
    .map((c) => ({ value: c.id, label: `${c.name} tee` }));
  return (
    <DevSegmented
      compact={compact}
      accessibilityLabel="Put a ball on a course's tee"
      options={options}
      value={round.course.id ?? null}
      disabled={!sim || sim.endedBy != null}
      onChange={(course: CourseId) => onTee(courseTeeEvents(course))}
    />
  );
}
