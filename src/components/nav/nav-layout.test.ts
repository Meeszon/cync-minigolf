import { layout } from '@/theme/layout';

import { navLayout } from './nav-layout';

describe('navLayout', () => {
  it('is the theme nav on the mini', () => {
    expect(navLayout(layout.nav, 22, 1)).toEqual({ ...layout.nav, number: 22 });
  });

  it('grows a little on a Pro Max, the rings even and their gap kept', () => {
    const nav = navLayout(layout.nav, 22, 430 / 375);
    expect(nav.ring).toBe(62);
    expect(nav.progress.ring - nav.ring).toBe(layout.nav.progress.ring - layout.nav.ring);
    expect(nav.height - nav.progress.ring).toBe(layout.nav.height - layout.nav.progress.ring);
  });
});
