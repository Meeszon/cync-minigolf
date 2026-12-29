import type { Page } from '@playwright/test';

import { expect, test } from './app-test';
import { IPHONE } from './iphone';
import { PAR_CODE, VENUE_CODES } from './join-code';
import { expectOnTop, tap } from './tap';

const APP_CODE = /\/_expo\/static\/js\//;

const STEPS = [
  'Choose the course you’ll play first',
  'Pick your ball and add your name',
  'Just play, we keep score',
  'Order drinks, brought to you on the course',
];

async function expectIntro(app: Page, steps: string[]) {
  await expect(app.getByRole('heading', { name: 'How it works' })).toBeVisible();
  await expect(app.getByRole('listitem').getByRole('paragraph')).toHaveText(steps);
  const loaded = await app.evaluate(() =>
    performance.getEntriesByType('resource').map((entry) => entry.name),
  );
  expect(loaded.filter((url) => APP_CODE.test(url))).toEqual([]);
}

async function expectJoined(app: Page) {
  await expect(app.getByTestId('join-code')).toHaveText(PAR_CODE, { timeout: 30_000 });
  await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-course-screen'));
}

test.describe('a receipt link on Android', () => {
  test.use({ start: `/j/${PAR_CODE}`, opensApp: false });

  test('shows the intro, whose one button types the code into Join', async ({ app }) => {
    await expectIntro(app, STEPS);
    await tap(app.getByRole('link', { name: 'Start playing' }));
    await expectJoined(app);
  });
});

test.describe('a receipt link on an iPhone', () => {
  test.use({ start: `/j/${PAR_CODE}`, userAgent: IPHONE, opensApp: false });

  test('opens the App Clip on the first tap and the web app on the next', async ({ page, app }) => {
    const clip = 'https://clip.example/';
    await page.route(`${clip}**`, (route) => route.fulfill({ status: 204 }));
    await page.route(/\/j\/\d+$/, async (route) => {
      const response = await route.fetch({ url: new URL('/join-link.html', page.url()).href });
      const body = (await response.text()).replace(
        'name="app-clip-url" content=""',
        `name="app-clip-url" content="${clip}{code}"`,
      );
      await route.fulfill({ response, body });
    });
    await page.reload();
    await expectIntro(app, STEPS);
    const start = app.getByRole('link', { name: 'Start playing' });
    await expect(start).toHaveAttribute('href', `${clip}${PAR_CODE}`);
    const opened = page.waitForRequest(`${clip}${PAR_CODE}`);
    await tap(start);
    await opened;
    await expect(start).toHaveAttribute('href', `/join/${PAR_CODE}`);
    await tap(start);
    await expectJoined(app);
  });

  test('goes straight to the web app while there is no App Clip link', async ({ app }) => {
    await tap(app.getByRole('link', { name: 'Start playing' }));
    await expectJoined(app);
  });
});

test.describe('a receipt link at a venue with one course', () => {
  test.use({ start: `/j/${VENUE_CODES.tapins}`, opensApp: false });

  test('leaves out the course step', async ({ page, app }) => {
    await page.route(/\/j\/\d+$/, async (route) => {
      const response = await route.fetch({ url: new URL('/join-link.html', page.url()).href });
      const body = (await response.text()).replace(
        'name="course-picker" content=""',
        'name="course-picker" content="false"',
      );
      await route.fulfill({ response, body });
    });
    await page.reload();
    await expectIntro(app, STEPS.slice(1));
  });
});

test.describe('a receipt link without a 4-digit code', () => {
  test.use({ start: '/j/12', userAgent: IPHONE });

  test('goes straight to the web app', async ({ app }) => {
    await expect(app).toHaveURL(/\/$/);
  });
});

test('a receipt link with the app open types its code into Join and joins', async ({ app }) => {
  await app.evaluate((code) => {
    window.history.pushState(null, '', `/j/${code}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, PAR_CODE);
  await expect(app.getByTestId('join-code')).toHaveText(PAR_CODE);
  await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-course-screen'));
});
