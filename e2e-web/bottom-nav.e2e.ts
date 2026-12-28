import { expect, test } from './app-test';
import { closeOrderHelp } from './order-help';
import { expectOnTop, tap } from './tap';

const pages = [
  { tab: 'Order food and drinks', screen: 'order-screen' },
  { tab: 'Join a round', screen: 'join-screen' },
  { tab: 'Stats', screen: 'stats-screen' },
  { tab: 'Join a round', screen: 'join-screen' },
];

test('every bottom nav tap lands, ten times round', async ({ app }) => {
  const tabOn = (screen: string, tab: string) =>
    app.getByTestId(screen).getByRole('tablist', { name: 'Main' }).getByRole('tab', { name: tab });
  let from = 'join-screen';
  for (let lap = 1; lap <= 10; lap++) {
    for (const { tab, screen } of pages) {
      await test.step(`lap ${lap}: ${from} → ${tab}`, async () => {
        await tap(tabOn(from, tab));
        await expectOnTop(app.getByTestId(screen));
        if (lap === 1 && screen === 'order-screen') await closeOrderHelp(app.getByTestId(screen));
        await expect(tabOn(screen, tab), `${tab} is lit`).toHaveAttribute('aria-selected', 'true');
      });
      from = screen;
    }
  }
});
