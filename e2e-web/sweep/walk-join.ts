import { expect } from '../app-test';
import { tap } from '../tap';
import type { Walk } from './walk';

const STUCK_MS = 10_000;

export async function receiptLink({ app, shot }: Walk, code: string) {
  await expect(app.getByRole('heading', { name: `Round ${code}` })).toBeVisible();
  await shot('receipt-link');
}

export async function join({ app, shot, button }: Walk, code: string) {
  await app.goto('/');
  await expect(app.getByTestId('join-screen')).toBeVisible({ timeout: 30_000 });
  await shot('join');
  await tap(button('Round code. Tap to type it.'));
  const pad = app.getByLabel('Number pad');
  for (const digit of code) await tap(pad.getByRole('button', { name: digit, exact: true }));
  const course = app.getByTestId('pick-course-screen');
  const ball = app.getByTestId('pick-ball-screen');
  const picking = course.or(ball).first();
  await expect(picking)
    .toBeVisible({ timeout: STUCK_MS })
    .catch(async () => {
      await shot('stuck-after-join');
      await app.goto('/');
      await expect(picking).toBeVisible({ timeout: 30_000 });
    });
  if (await course.isVisible()) {
    await shot('pick-course');
    await tap(app.getByTestId('play-course-button'));
    await expect(ball).toBeVisible({ timeout: 15_000 });
  }
}

export async function pickBallAndGroup({ app, shot, button }: Walk) {
  await shot('pick-ball');
  const seats = app.getByLabel('Balls in this round');
  await tap(seats.getByRole('button', { name: /^[\w ]+ ball$/ }).first());
  await shot('pick-ball-chosen');
  await tap(button('This is my ball'));
  const name = app.getByRole('textbox', { name: /your name/i });
  await expect(name).toBeEditable();
  await shot('your-name');
  await tap(name);
  await name.pressSequentially('Kim');
  await shot('your-name-typed');
  await tap(button('Continue'));
  await expect(button('Join the round')).toBeVisible();
  await shot('your-group');
  await tap(button('Join the round'));
  await expect(app.getByTestId('round-screen')).toBeVisible({ timeout: 15_000 });
  await shot('round-start');
}
