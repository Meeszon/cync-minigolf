import { useStore } from 'zustand';

import { FAKE_DATA_NAMES, type FakeDataName } from '@/backend/fake-data/types';

import { chooseFakeData } from './choose-fake-data';
import { DevRow, DevSection, DevSegmented, type DevOption } from './dev-ui';
import { dataControls } from './fake-controls';

const LABELS: Record<FakeDataName, string> = {
  demo: 'Demo',
  worst: 'Worst',
  empty: 'Empty',
  one: 'One',
};
const OPTIONS: DevOption<FakeDataName>[] = FAKE_DATA_NAMES.map((value) => ({
  value,
  label: LABELS[value],
}));

export function DataSection() {
  const name = useStore(dataControls.store, (s) => s.name);
  return (
    <DevSection title="Fake data" detail="starts a new visit and round">
      <DevRow first label="Data">
        <DevSegmented
          accessibilityLabel="Fake data"
          options={OPTIONS}
          value={name}
          onChange={(next) => void chooseFakeData(next)}
        />
      </DevRow>
    </DevSection>
  );
}
