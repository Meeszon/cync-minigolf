import { expect, test } from './app-test';
import { expectOnTop, tap } from './tap';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const APP_CODE = /\/_expo\/static\/js\//;

test.describe('a receipt link on Android', () => {
  test.use({ start: '/j/2125' });

  test('goes straight to Join, types its code in and joins', async ({ app }) => {
    await expect(app.getByTestId('join-code')).toHaveText('2125');
    await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(app.getByTestId('pick-course-screen'));
  });
});

test.describe('a receipt link on an iPhone', () => {
  test.use({ start: '/j/2125', userAgent: IPHONE, opensApp: false });

  test('shows the light page, whose browser path types the code into Join', async ({ app }) => {
    await expect(app.getByRole('heading', { name: 'Round 2125' })).toBeVisible();
    await expect(app.getByRole('link', { name: 'Start playing' })).toHaveAttribute(
      'href',
      /\/j\/2125$/,
    );
    const loaded = await app.evaluate(() =>
      performance.getEntriesByType('resource').map((entry) => entry.name),
    );
    expect(loaded.filter((url) => APP_CODE.test(url))).toEqual([]);

    await tap(app.getByRole('link', { name: 'Continue in browser' }));
    await expect(app.getByTestId('join-code')).toHaveText('2125', { timeout: 30_000 });
    await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(app.getByTestId('pick-course-screen'));
  });
});

test('a receipt link with the app open types its code into Join and joins', async ({ app }) => {
  await app.evaluate(() => {
    window.history.pushState(null, '', '/j/2125');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(app.getByTestId('join-code')).toHaveText('2125');
  await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-course-screen'));
});
