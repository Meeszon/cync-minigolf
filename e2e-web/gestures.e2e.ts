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

test('Results: a swipe changes step, also on the chart, and a held finger picks a hole', async ({
  app,
}) => {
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
  const wholeRound = await chart.innerText();
  const y = rest.y + 200;
  const [left, middle, right] = [80, 200, 400].map((x) => ({ x, y }));

  await app.touchscreen.tap(middle.x, y);
  await expect.poll(() => chart.innerText()).not.toBe(wholeRound);
  await swipe(app, left, right, { pressMs: 400 });
  await expect.poll(() => chart.innerText()).toBe(wholeRound);
  await swipe(app, left, right, { pressMs: 400, steps: 2 });
  await expect.poll(() => chart.innerText()).toBe(wholeRound);

  await swipe(app, middle, middle, {
    pressMs: 400,
    during: () => expect.poll(() => chart.innerText()).not.toBe(wholeRound),
  });
  await swipe(app, right, left, {
    pressMs: 400,
    during: async () => {
      expect(await placeOf(chart)).toEqual(rest);
      expect(await chart.innerText()).not.toBe(wholeRound);
    },
  });
  await expect(next).toHaveText('Next: the leaderboard');
  await swipe(app, left, right, { pressMs: 400 });
  await expect.poll(() => chart.innerText()).toBe(wholeRound);

  await swipe(app, { x: 330, y }, left, {
    during: async () => {
      expect((await placeOf(chart)).x).toBeLessThan(rest.x - 150);
      expect(await chart.innerText()).toBe(wholeRound);
    },
  });
  await expect(next).toHaveText('Home');
  await swipe(app, above.left, above.right);
  await expect(next).toHaveText('Next: the leaderboard');
  await app.waitForTimeout(600);
  await tap(next);
  await expect(next).toHaveText('Home');
});
