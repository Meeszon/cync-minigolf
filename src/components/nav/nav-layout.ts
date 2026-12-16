import { useMemo } from 'react';

import type { layout } from '@/theme/layout';
import { grow } from '@/theme/screen-size';
import { useTheme } from '@/theme/theme-provider';

import { useScreenSize } from '../screen/use-screen-size';

type Widen<T> = { [K in keyof T]: T[K] extends number ? number : Widen<T[K]> };

export type NavLayout = Widen<typeof layout.nav> & {
  number: number;
};

const navGrowth = { share: 0.5, max: 1.06 };

export function navLayout(nav: typeof layout.nav, numberSize: number, scale: number): NavLayout {
  const k = grow(1, scale, navGrowth);
  // Even, so the rings' centre stays on a whole point.
  const ring = Math.round((nav.ring * k) / 2) * 2;
  const progress = ring + nav.progress.ring - nav.ring;
  const icon = Math.round(nav.icon * k);
  return {
    ...nav,
    height: progress + nav.height - nav.progress.ring,
    ring,
    progress: { ...nav.progress, ring: progress },
    icon,
    badgeOffset: (nav.badgeOffset * icon) / nav.icon,
    number: Math.round((numberSize * ring) / nav.ring),
  };
}

export function useNavLayout(): NavLayout {
  const theme = useTheme();
  const { scale } = useScreenSize();
  const numberSize = theme.text.navNumber.fontSize ?? 0;
  return useMemo(
    () => navLayout(theme.layout.nav, numberSize, scale),
    [numberSize, scale, theme.layout.nav],
  );
}
