import { useMemo } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { BallSpot } from '@/components/ball';
import { rowSeatMark } from '@/components/players/player-row';
import type { Theme } from '@/theme/theme';

export interface GroupSeat extends BallSpot {
  seatMark: number;
}

export interface GroupGeometry {
  listTop: SharedValue<number>;
  scrollY: SharedValue<number>;
  lift: SharedValue<number>;
}

export function useGroupGeometry(): GroupGeometry {
  const listTop = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const lift = useSharedValue(0);
  return useMemo(() => ({ listTop, scrollY, lift }), [lift, listTop, scrollY]);
}

export function yourSeatSpot(geometry: GroupGeometry, layout: Theme['layout']): GroupSeat {
  return {
    x: layout.screenInset + layout.rowPadLeft + layout.rowBall / 2,
    y: geometry.listTop.get() + layout.rowHeight / 2 - geometry.scrollY.get() - geometry.lift.get(),
    size: layout.rowBall,
    seatMark: rowSeatMark(layout.rowBall, layout.rowBallMark),
  };
}
