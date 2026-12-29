import { expect, type Page } from '@playwright/test';

import { PAR_CODE } from './join-code';
import { expectOnTop, tap } from './tap';

export const ROUND_MS = 5 * 60_000;

const buttonIn = (app: Page) => (name: string | RegExp) =>
  app.getByRole('button', { name, exact: true });

export async function typeRoundCode(app: Page) {
  const button = buttonIn(app);
  await tap(button('Round code. Tap to type it.'));
  const pad = app.getByLabel('Number pad');
  for (const digit of PAR_CODE) await tap(pad.getByRole('button', { name: digit, exact: true }));
  await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-course-screen'));
  await tap(app.getByTestId('play-course-button'));
  await expect(app.getByTestId('pick-ball-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-ball-screen'));
}

export async function pickBallAndJoin(app: Page) {
  const button = buttonIn(app);
  const seats = app.getByLabel('Balls in this round');
  await tap(seats.getByRole('button', { name: /^[\w ]+ ball$/ }).first());
  await tap(button('This is my ball'));
  const name = app.getByRole('textbox', { name: /your name/i });
  await expect(name).toBeEditable();
  await tap(name);
  await name.pressSequentially('Kim');
  await expect(name).toHaveValue('Kim');
  await tap(button('Continue'));
  await tap(button('Join the round'));
  await expect(app.getByTestId('round-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('round-screen'));
}

export async function playToResults(app: Page) {
  const keepPlaying = buttonIn(app)('Keep playing');
  const results = app.getByTestId('results-screen');
  for (;;) {
    await expect(results.or(keepPlaying).first()).toBeVisible({ timeout: ROUND_MS });
    if (await results.isVisible()) break;
    await tap(keepPlaying);
    await expect(keepPlaying).toBeHidden();
  }
  await expectOnTop(results);
}
