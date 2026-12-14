import type { ReactNode } from 'react';

import { SideGlideView } from '@/components/motion';
import { scoresLayout } from '@/components/scores/score-grid-layout';

/** Mounted from the start (away to the right), so the first glide to Scores has nothing to build. */
export function ScoresLayer({
  shown,
  top,
  children,
}: {
  shown: boolean;
  top: number;
  children: ReactNode;
}) {
  return (
    <SideGlideView
      place={shown ? 0 : 1}
      style={{
        position: 'absolute',
        top,
        left: scoresLayout.inset,
        right: scoresLayout.inset,
      }}
    >
      {children}
    </SideGlideView>
  );
}
