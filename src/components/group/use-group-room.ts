import { useMemo } from 'react';

import { spread } from '@/theme/screen-size';

import { useScreenSize } from '../screen/use-screen-size';
import { GROUP_LAYOUT } from './group-layout';

export function useGroupRoom() {
  const { roomY } = useScreenSize();
  return useMemo(() => spread(roomY, GROUP_LAYOUT.room), [roomY]);
}
