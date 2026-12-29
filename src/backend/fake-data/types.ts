import type { Course, ScoreField } from '@/domain';
import type { Menu } from '@/order/types';
import type { RoundPlan } from '@/round/simulator/round-plan';
import type { VenueHistory } from '@/stats/fake-stats-service';

export const FAKE_DATA_NAMES = ['demo', 'worst', 'empty', 'one'] as const;

export type FakeDataName = (typeof FAKE_DATA_NAMES)[number];

export interface FakeDataSet {
  menu: Menu;
  history: VenueHistory;
  field: (course: Course, seed: number) => ScoreField;
  round?: RoundPlan;
  yourName?: string;
}
