type Tab = 'order' | 'centre' | 'stats' | 'scores';

interface NavNow {
  active?: 'order' | 'stats' | 'scores';
  started: boolean;
  order: boolean;
  stats: boolean;
}

export function navNeighbours({ active, started, order, stats }: NavNow): {
  left?: Tab;
  right?: Tab;
} {
  if (active === 'order') return { right: 'centre' };
  if (active) return { left: 'centre' };
  return {
    left: order ? 'order' : undefined,
    right: started ? 'scores' : stats ? 'stats' : undefined,
  };
}
