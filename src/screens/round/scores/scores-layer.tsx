import type { ReactNode } from 'react';

import { SideGlideView } from '@/components/motion';
import { scoresLayout } from '@/components/scores/score-grid-layout';

export function ScoresLayer({
  shown,
  hidden,
  top,
  children,
}: {
  shown: boolean;
  hidden: boolean;
  top: number;
  children: ReactNode;
}) {
  return (
    <SideGlideView
      place={shown ? 0 : 1}
      hidden={hidden}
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
