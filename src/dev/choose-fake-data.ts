import type { FakeDataName } from '@/backend/fake-data/types';
import { startNewVisit } from '@/navigation/new-visit';
import { orderStore } from '@/order/app-order';

import { joinNewRound } from './dev-actions';
import { dataControls, simulatorControls } from './fake-controls';
import { useStripStore } from './strip-store';

const DEMO_ROUND = { ballCount: 4, holes: 18 } as const;

const ON_JOIN_MS = 500;

export async function chooseFakeData(name: FakeDataName) {
  dataControls.choose(name);
  const { ballCount, holes } = dataControls.current().round ?? DEMO_ROUND;
  const { setBallCount, setHoles } = useStripStore.getState();
  setBallCount(ballCount);
  setHoles(holes);
  await startNewVisit();
  simulatorControls.reset();
  orderStore.setState({ menu: null, category: '' });
  await orderStore.getState().loadMenu();
  await new Promise((resolve) => setTimeout(resolve, ON_JOIN_MS));
  await joinNewRound({ ballCount, holes });
}
