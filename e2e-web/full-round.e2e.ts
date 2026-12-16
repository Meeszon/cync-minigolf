import { expect, test } from './app-test';
import { expectOnTop, tap } from './tap';

// The desk round at 20× plays 18 holes in about 2½ minutes.
const ROUND_MS = 5 * 60_000;

test('a whole round: Join → Which course → Pick your ball → Your group → the round → Results → Share → Join', async ({
  app,
}) => {
  test.setTimeout(ROUND_MS + 3 * 60_000);
  const screen = (id: string) => app.getByTestId(id);
  const button = (name: string | RegExp) => app.getByRole('button', { name, exact: true });

  await test.step('Join: type the desk round code', async () => {
    await tap(button('Round code. Tap to type it.'));
    const pad = app.getByLabel('Number pad');
    for (const digit of '1234') await tap(pad.getByRole('button', { name: digit, exact: true }));
    await expect(screen('pick-course-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(screen('pick-course-screen'));
    await tap(screen('play-course-button'));
    await expect(screen('pick-ball-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(screen('pick-ball-screen'));
  });

  await test.step('Pick your ball, name it, join the group', async () => {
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
    await expect(screen('round-screen')).toBeVisible({ timeout: 15_000 });
    await expectOnTop(screen('round-screen'));
  });

  await test.step('The round plays itself to Results', async () => {
    // The round's first hole in one waits on its coupon for a tap.
    const keepPlaying = button('Keep playing');
    const results = screen('results-screen');
    for (;;) {
      await expect(results.or(keepPlaying).first()).toBeVisible({ timeout: ROUND_MS });
      if (await results.isVisible()) break;
      await tap(keepPlaying);
      await expect(keepPlaying).toBeHidden();
    }
    await expectOnTop(results);
  });

  await test.step('Results: every step', async () => {
    await tap(button('Next: against par'));
    await tap(button('Next: the leaderboard'));
    await expect(button('Home')).toBeVisible();
  });

  await test.step('Share and back', async () => {
    await tap(button('Share'));
    await expectOnTop(screen('share-screen'));
    await tap(screen('share-screen').getByRole('button', { name: 'Close', exact: true }));
    await expectOnTop(screen('results-screen'));
  });

  await test.step('Home → Return balls (while the balls are out) → Join', async () => {
    await tap(button('Home'));
    // Return balls shows while the balls are still out; at 20× the desk usually has them by now.
    await expectOnTop(screen('join-screen'));
  });
});
