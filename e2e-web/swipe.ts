import type { Locator, Page } from '@playwright/test';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface Spot {
  x: number;
  y: number;
}

interface Drag {
  steps?: number;
  stepMs?: number;
  holdMs?: number;
  pressMs?: number;
  during?: () => Promise<void>;
}

export async function swipe(
  page: Page,
  from: Spot,
  to: Spot,
  { steps = 10, stepMs = 16, holdMs = 0, pressMs = 0, during }: Drag = {},
) {
  const finger = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Spot) =>
    finger.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  await touch('touchStart', from);
  if (pressMs) await sleep(pressMs);
  // Waiting for each answer spaces the moves too far apart for the app to see a flick.
  const moves: Promise<unknown>[] = [];
  for (let i = 1; i <= steps; i++) {
    await sleep(stepMs);
    const t = i / steps;
    moves.push(
      touch('touchMove', {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      }),
    );
  }
  if (holdMs) await sleep(holdMs);
  await during?.();
  await Promise.all([...moves, touch('touchEnd')]);
  await finger.detach();
}

export function placeOf(target: Locator) {
  return target.evaluate((element) => {
    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    const { x, y } = element.getBoundingClientRect();
    return { x: Math.round(x), y: Math.round(y), opacity: Number(opacity.toFixed(2)) };
  });
}
