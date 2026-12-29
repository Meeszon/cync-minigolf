import { createStore } from 'zustand/vanilla';

import { FAKE_MENU } from '@/order/fake-order-service';
import type { KeyValueStorage } from '@/round/storage';
import { simulatedField } from '@/round/simulator/score-field';
import { demoHistory } from '@/stats/fake-stats-service';

import { one } from './one';
import { FAKE_DATA_NAMES, type FakeDataName, type FakeDataSet } from './types';
import { worst } from './worst';

const KEY = 'dev.fakeData';

const SETS: Record<FakeDataName, FakeDataSet> = {
  demo: { menu: FAKE_MENU, history: demoHistory, field: simulatedField },
  worst,
  empty: { menu: [], history: () => [], field: () => ({ days: 30, totals: [] }) },
  one,
};

const nameFrom = (value: string | null | undefined) =>
  FAKE_DATA_NAMES.find((name) => name === value);

export function createFakeData(asked?: string) {
  const start = nameFrom(asked);
  const store = createStore<{ name: FakeDataName }>(() => ({ name: start ?? 'demo' }));
  let storage: KeyValueStorage | null = null;
  let restored = Promise.resolve();
  const restore = async (from: KeyValueStorage) => {
    const saved = nameFrom(await from.getItem(KEY).catch(() => null));
    if (saved) store.setState({ name: saved });
  };
  return {
    store,
    current: () => SETS[store.getState().name],
    settled: () => restored.then(() => SETS[store.getState().name]),
    keepIn(kept: KeyValueStorage) {
      storage = kept;
      if (!start) restored = restore(kept);
      return restored;
    },
    choose(name: FakeDataName) {
      store.setState({ name });
      void storage?.setItem(KEY, name).catch(() => undefined);
    },
  };
}

export type FakeData = ReturnType<typeof createFakeData>;
