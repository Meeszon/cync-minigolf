import { expect, test } from './app-test';
import { expectOnTop } from './tap';

test.describe('a receipt link opening the app', () => {
  test.use({ start: '/j/1234' });

  test('types its code into Join and joins', async ({ app }) => {
    await expect(app.getByTestId('join-code')).toHaveText('1234');
    await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(app.getByTestId('pick-course-screen'));
  });
});

test('a receipt link with the app open types its code into Join and joins', async ({ app }) => {
  await app.evaluate(() => {
    window.history.pushState(null, '', '/j/1234');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(app.getByTestId('join-code')).toHaveText('1234');
  await expect(app.getByTestId('pick-course-screen')).toBeVisible({ timeout: 15_000 });
  await expectOnTop(app.getByTestId('pick-course-screen'));
});
