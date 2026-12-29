import { expect, test } from './app-test';
import { pickBallAndJoin, playToResults, ROUND_MS, typeRoundCode } from './play-round';
import { expectOnTop, tap } from './tap';

test('a whole round: Join → Which course → Pick your ball → Your group → the round → Results → Share → Join', async ({
  app,
}) => {
  test.setTimeout(ROUND_MS + 3 * 60_000);
  const screen = (id: string) => app.getByTestId(id);
  const button = (name: string | RegExp) => app.getByRole('button', { name, exact: true });

  await test.step('Join: type the desk round code', () => typeRoundCode(app));
  await test.step('Pick your ball, name it, join the group', () => pickBallAndJoin(app));
  await test.step('The round plays itself to Results', () => playToResults(app));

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
    await expectOnTop(screen('join-screen'));
  });
});
