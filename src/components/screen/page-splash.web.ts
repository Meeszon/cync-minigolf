import type { Gradient, VenueColors } from '@/venue/types';

import { cssGradient } from '../ground';

const GROUND_KEY = 'page.ground';

export function removePageSplash(): void {
  document.getElementById('splash')?.remove();
}

export function paintPage(ground: Gradient, colors: VenueColors): void {
  const image = cssGradient(ground);
  const top = ground.colors[0];
  const { ink, buttonFill, buttonEdge } = colors;
  document.documentElement.style.setProperty('--ground', image);
  document.documentElement.style.setProperty('--ground-top', top);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top);
  try {
    localStorage.setItem(GROUND_KEY, JSON.stringify({ image, top, ink, buttonFill, buttonEdge }));
  } catch {
    // Private mode can refuse storage; the next load then paints the default ground.
  }
}
