import { useMemo } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { BallSpot } from '@/components/ball';
import { rowSeatMark } from '@/components/players/player-row';
import type { Theme } from '@/theme/theme';

/** Your seat on Your group, and how its mark prints (BallPose.seatMark). */
export interface GroupSeat extends BallSpot {
  seatMark: number;
}

/** Where Your group's list is, for the ball that lands in your seat. */
export interface GroupGeometry {
  listTop: SharedValue<number>;
  scrollY: SharedValue<number>;
  /** How far the keyboard has lifted the list. */
  lift: SharedValue<number>;
}

export function useGroupGeometry(): GroupGeometry {
  const listTop = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const lift = useSharedValue(0);
  return useMemo(() => ({ listTop, scrollY, lift }), [lift, listTop, scrollY]);
}

/** Your seat's ball on screen (the first row's), where it is now. */
export function yourSeatSpot(geometry: GroupGeometry, layout: Theme['layout']): GroupSeat {
  return {
    x: layout.screenInset + layout.rowPadLeft + layout.rowBall / 2,
    y: geometry.listTop.get() + layout.rowHeight / 2 - geometry.scrollY.get() - geometry.lift.get(),
    size: layout.rowBall,
    seatMark: rowSeatMark(layout.rowBall, layout.rowBallMark),
  };
}
