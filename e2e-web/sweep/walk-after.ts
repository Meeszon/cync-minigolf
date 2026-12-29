import { expect } from '../app-test';
import { tap } from '../tap';
import { SWEEP_DATA } from './sweep-options';
import type { Walk } from './walk';

const PLAYED_OUT_MS = 6_000;

export async function resultsAndShare({ app, shot, button }: Walk) {
  const results = app.getByTestId('results-screen');
  const playedOut = async () => {
    if (SWEEP_DATA !== 'demo') await app.waitForTimeout(PLAYED_OUT_MS);
  };
  await playedOut();
  await shot('results');
  await tap(button('Next: against par'));
  await playedOut();
  await shot('results-par');
  await tap(button('Next: the leaderboard'));
  await expect(button('Home')).toBeVisible();
  await playedOut();
  await shot('results-leaderboard');
  await tap(button('Share'));
  const share = app.getByTestId('share-screen');
  await expect(share).toBeVisible();
  await shot('share');
  await tap(share.getByRole('button', { name: 'Close', exact: true }));
  await expect(results).toBeVisible();
}

export async function returnBallsAndStats({ app, shot, button }: Walk) {
  await tap(button('Home'));
  const returnBalls = app.getByTestId('return-balls-screen');
  const join = app.getByTestId('join-screen');
  await expect(returnBalls.or(join).filter({ visible: true }).first()).toBeVisible();
  if (await returnBalls.isVisible()) await shot('return-balls');
  await expect(join).toBeVisible({ timeout: 30_000 });
  await tap(join.getByRole('tablist', { name: 'Main' }).getByRole('tab', { name: 'Stats' }));
  await expect(app.getByTestId('stats-screen')).toBeVisible();
  await shot('stats');
}
