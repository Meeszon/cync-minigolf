import type { Locator } from '@playwright/test';

import { expect, test } from './app-test';
import { closeOrderHelp } from './order-help';
import { pickBallAndJoin, playToResults, ROUND_MS, typeRoundCode } from './play-round';
import { placeOf, swipe } from './swipe';
import { expectOnTop, tap } from './tap';

const RACE_REPLAY_MS = 8_000;
const LEFT = { x: 80, y: 480 };
const RIGHT = { x: 330, y: 480 };

async function expectAt(target: Locator, place: Awaited<ReturnType<typeof placeOf>>) {
  await expect.poll(() => placeOf(target)).toEqual(place);
}

test('a sideways swipe turns the page, and a short one springs back', async ({ app }) => {
  const join = app.getByTestId('join-screen');
  const code = app.getByTestId('join-code');
  const rest = await placeOf(code);

  await swipe(
    app,
    LEFT,
    { ...LEFT, x: LEFT.x + 60 },
    {
      stepMs: 40,
      holdMs: 150,
      during: async () => expect((await placeOf(code)).x).toBeGreaterThan(rest.x + 30),
    },
  );
  await expectAt(code, rest);
  await expectOnTop(join);

  await swipe(app, LEFT, RIGHT);
  const order = app.getByTestId('order-screen');
  await expectOnTop(order);
  await closeOrderHelp(order);
  await swipe(app, RIGHT, LEFT);
  await expectOnTop(join);
  await expectAt(code, rest);
  await swipe(app, RIGHT, LEFT);
  await expectOnTop(app.getByTestId('stats-screen'));
});

test('a sheet follows a pull down, and closes on a long one or a flick', async ({ app }) => {
  const join = app.getByTestId('join-screen');
  const help = join.getByRole('button', { name: 'Help', exact: true });
  const gotIt = join.getByRole('button', { name: 'Got it' });
  const open = async () => {
    await tap(help);
    await expect(gotIt).toBeInViewport({ ratio: 1 });
    await app.waitForTimeout(600);
    return placeOf(gotIt);
  };
  const rest = await open();
  const from = { x: 200, y: rest.y - 100 };

  await swipe(app, from, { ...from, y: from.y + 50 }, { stepMs: 40, holdMs: 150 });
  await expectAt(gotIt, rest);
  await swipe(app, from, { ...from, y: 900 }, { stepMs: 40, holdMs: 150 });
  await expect(gotIt).not.toBeInViewport();
  expect(await open()).toEqual(rest);
  await swipe(app, from, { ...from, y: from.y + 110 }, { steps: 4 });
  await expect(gotIt).not.toBeInViewport();
  await expectOnTop(join);
});

test('Results: a swipe changes step, and a finger on the chart does not', async ({ app }) => {
  test.setTimeout(ROUND_MS + 2 * 60_000);
  await typeRoundCode(app);
  await pickBallAndJoin(app);
  await playToResults(app);

  const next = app.getByTestId('results-next');
  const chart = app.getByRole('img', { name: /^Strokes against par/ });
  const above = { left: { x: 80, y: 200 }, right: { x: 330, y: 200 } };
  await swipe(app, above.right, above.left);
  await expect(next).toHaveText('Next: the leaderboard');
  await expect.poll(async () => (await placeOf(chart)).opacity).toBe(1);
  await app.waitForTimeout(RACE_REPLAY_MS);

  const rest = await placeOf(chart);
  const y = rest.y + 200;
  await swipe(
    app,
    { x: 330, y },
    { x: 80, y },
    {
      during: async () => expect(await placeOf(chart)).toEqual(rest),
    },
  );
  await expect(next).toHaveText('Next: the leaderboard');

  await swipe(app, above.right, above.left);
  await expect(next).toHaveText('Home');
  await swipe(app, above.left, above.right);
  await expect(next).toHaveText('Next: the leaderboard');
  await tap(next);
  await expect(next).toHaveText('Home');
});
