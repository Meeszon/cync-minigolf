import { expect } from '../app-test';
import { tap } from '../tap';
import type { Walk } from './walk';

const ROUND_MS = 5 * 60_000;
const MOMENT_MS = 8_000;

function seenOpacity(element: Element) {
  let opacity = 1;
  for (let n: Element | null = element; n; n = n.parentElement) {
    opacity *= Number(getComputedStyle(n).opacity);
  }
  return opacity;
}

const navTab = ({ app }: Walk, name: string | RegExp) =>
  app.getByTestId('round-screen').getByRole('tab', { name });

async function keepPlaying({ shot, button }: Walk, seen: { aced: boolean }) {
  const keep = button('Keep playing');
  if (!(await keep.isVisible())) return;
  await expect.poll(() => keep.evaluate(seenOpacity), { timeout: MOMENT_MS }).toBe(1);
  if (!seen.aced) await shot('hole-in-one');
  seen.aced = true;
  await tap(keep);
  await expect(keep).toBeHidden();
}

export async function scoresAndFix(walk: Walk, seen: { aced: boolean }) {
  const { app, shot, button } = walk;
  await keepPlaying(walk, seen);
  await shot('in-round');
  await tap(navTab(walk, 'Scores'));
  await expect(app.getByText('Scores', { exact: true }).first()).toBeVisible();
  await shot('scores');
  await tap(app.getByTestId('round-screen').getByTestId('nav-centre'));
  await keepPlaying(walk, seen);
  await tap(button(/pick a hole to fix$/));
  await expect(button('Close without saving')).toBeVisible();
  await shot('fix-score');
  await tap(button('Close without saving'));
}

export async function untilAced(walk: Walk, seen: { aced: boolean }) {
  const keep = walk.button('Keep playing');
  const results = walk.app.getByTestId('results-screen');
  if (seen.aced) return;
  await expect(keep.or(results).first()).toBeVisible({ timeout: ROUND_MS });
  await keepPlaying(walk, seen);
}

export async function untilResults(walk: Walk, seen: { aced: boolean }) {
  const keep = walk.button('Keep playing');
  const results = walk.app.getByTestId('results-screen');
  for (;;) {
    await expect(results.or(keep).first()).toBeVisible({ timeout: ROUND_MS });
    if (await results.isVisible()) return;
    await keepPlaying(walk, seen);
  }
}
