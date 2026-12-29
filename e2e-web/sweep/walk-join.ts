import { expect } from '../app-test';
import { WORST_NAME } from '../../src/backend/fake-data/worst-names';
import { closeOrderHelp } from '../order-help';
import { swipe } from '../swipe';
import { tap } from '../tap';
import { SWEEP_DATA } from './sweep-options';
import type { Walk } from './walk';

const STUCK_MS = 10_000;
const PLAYER = SWEEP_DATA === 'worst' ? WORST_NAME : 'Kim';

export async function receiptLink({ app, shot }: Walk) {
  await expect(app.getByRole('heading', { name: 'How it works' })).toBeVisible();
  await shot('receipt-link');
}

export async function beforeTheRound({ app, shot }: Walk) {
  if (SWEEP_DATA === 'demo') return;
  const tabOf = (screen: string, name: string) =>
    app.getByTestId(screen).getByRole('tablist', { name: 'Main' }).getByRole('tab', { name });
  await app.goto('/');
  await expect(app.getByTestId('join-screen')).toBeVisible({ timeout: 30_000 });
  await tap(tabOf('join-screen', 'Stats'));
  await expect(app.getByTestId('stats-screen')).toBeVisible();
  await shot('stats-before-the-round');
  await tap(tabOf('stats-screen', 'Order food and drinks'));
  const order = app.getByTestId('order-screen');
  await expect(order).toBeVisible();
  await closeOrderHelp(order);
  await shot('order-before-the-round');
}

async function toTheLongCourse({ app, button }: Walk) {
  const { width = 0, height = 0 } = app.viewportSize() ?? {};
  const y = height / 2;
  await swipe(app, { x: width * 0.8, y }, { x: width * 0.2, y });
  await expect(button('Play Slate')).toBeVisible();
}

export async function join(walk: Walk, code: string) {
  const { app, shot, button } = walk;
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
    if (SWEEP_DATA === 'worst') {
      await toTheLongCourse(walk);
      await shot('pick-course-long');
    }
    await tap(app.getByTestId('play-course-button'));
    await expect(ball).toBeVisible({ timeout: 15_000 });
  }
}

export async function pickBallAndGroup({ app, shot, button }: Walk) {
  await shot('pick-ball');
  const seats = app.getByLabel('Balls in this round');
  const free = seats.getByRole('button', { name: /^[\w ]+ ball(, picked)?$/ }).first();
  await expect(free).toBeVisible();
  // The only free ball is picked already.
  if (!(await free.getAttribute('aria-label'))?.endsWith('picked')) await tap(free);
  await shot('pick-ball-chosen');
  await tap(button('This is my ball'));
  const name = app.getByRole('textbox', { name: /your name/i });
  await expect(name).toBeEditable();
  await shot('your-name');
  await tap(name);
  await name.pressSequentially(PLAYER);
  await shot('your-name-typed');
  await tap(button('Continue'));
  await expect(button('Join the round')).toBeVisible();
  await shot('your-group');
  await tap(button('Join the round'));
  await expect(app.getByTestId('round-screen')).toBeVisible({ timeout: 15_000 });
  await shot('round-start');
}
