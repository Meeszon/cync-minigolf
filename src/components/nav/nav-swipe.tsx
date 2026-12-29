import type { ReactNode } from 'react';

import { useTheme } from '@/theme/theme-provider';

import { PageSwipe } from '../motion';
import { useHeaderBottom } from '../screen/screen-header';
import { useBottomNavSpace } from './bottom-nav';
import { navNeighbours } from './nav-neighbours';

interface NavSwipeProps {
  active?: 'order' | 'stats' | 'scores';
  started?: boolean;
  onCentre?: () => void;
  onOrder?: () => void;
  onStats?: () => void;
  onScores?: () => void;
  shown?: boolean;
  enabled?: boolean;
  sidewaysScroll?: boolean;
  log?: string;
  children: ReactNode;
}

export function NavSwipe({
  active,
  started = false,
  onCentre,
  onOrder,
  onStats,
  onScores,
  ...page
}: NavSwipeProps) {
  const { order, stats } = useTheme().venue.features;
  const top = useHeaderBottom();
  const bottom = useBottomNavSpace();
  const { left, right } = navNeighbours({ active, started, order, stats });
  const open = { order: onOrder, centre: onCentre, stats: onStats, scores: onScores };
  return (
    <PageSwipe
      {...page}
      top={top}
      bottom={bottom}
      onLeft={left && open[left]}
      onRight={right && open[right]}
    />
  );
}
