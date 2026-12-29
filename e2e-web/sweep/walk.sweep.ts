import { test } from '../app-test';
import { IPHONE } from '../iphone';
import { screenCapture } from './capture';
import { pageProblems } from './page-problems';
import { sweepDir, sweepSizes, sweepVenues } from './sweep-options';
import { walkOn } from './walk';
import { resultsAndShare, returnBallsAndStats } from './walk-after';
import { beforeTheRound, join, pickBallAndGroup, receiptLink } from './walk-join';
import { orderAndCheckout } from './walk-order';
import { scoresAndFix, untilAced, untilResults } from './walk-round';

for (const size of sweepSizes()) {
  for (const { venue, code } of sweepVenues()) {
    test.describe(`${size.name} ${venue}`, () => {
      test.use({
        viewport: { width: size.width, height: size.height },
        userAgent: IPHONE,
        start: `/j/${code}`,
        opensApp: false,
      });

      test('every screen', async ({ app }) => {
        const dir = sweepDir(size.name, venue);
        const writeProblems = pageProblems(app);
        const walk = walkOn(app, screenCapture(app, dir, `${size.name} ${venue}`));
        const seen = { aced: false };
        try {
          await test.step('receipt link', () => receiptLink(walk));
          await test.step('stats and order first', () => beforeTheRound(walk));
          await test.step('join', () => join(walk, code));
          await test.step('pick your ball, your group', () => pickBallAndGroup(walk));
          await test.step('in round, scores, fix a score', () => scoresAndFix(walk, seen));
          await test.step('hole in one', () => untilAced(walk, seen));
          await test.step('order and checkout', () => orderAndCheckout(walk));
          await test.step('the round plays to results', () => untilResults(walk, seen));
          await test.step('results and share', () => resultsAndShare(walk));
          await test.step('return balls, stats', () => returnBallsAndStats(walk));
        } catch (failure) {
          await writeProblems(dir, failure);
          throw failure;
        }
        await writeProblems(dir);
      });
    });
  }
}
