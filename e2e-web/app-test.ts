import { test as base, expect, type ConsoleMessage, type Page } from '@playwright/test';

export { expect };

const ALLOWED: { text: RegExp; why: string }[] = [
  {
    text: /GL Driver Message .*GPU stall due to ReadPixels/,
    why: "CI Chrome's software GL, not the app",
  },
];

const RECEIPT_LINK = /^\/j\/[^/]+\/?$/;

const isPagePath = (url: URL) => url.pathname !== '/' && !/\.\w+$/.test(url.pathname);

interface Problem {
  kind: string;
  text: string;
  where: string;
}

export const test = base.extend<{ app: Page; start: string; opensApp: boolean }>({
  start: ['/', { option: true }],
  opensApp: [true, { option: true }],
  app: async ({ page, start, opensApp }, run, testInfo) => {
    const problems: Problem[] = [];
    const onConsole = (message: ConsoleMessage) => {
      const kind = message.type();
      if (kind !== 'error' && kind !== 'warning') return;
      const text = message.text();
      if (ALLOWED.some((allowed) => allowed.text.test(text))) return;
      const { url, lineNumber } = message.location();
      problems.push({ kind: `console.${kind}`, text, where: url ? `${url}:${lineNumber}` : '' });
    };
    page.on('console', onConsole);
    page.on('pageerror', (error) =>
      problems.push({ kind: 'pageerror', text: error.stack ?? error.message, where: '' }),
    );

    // `expo serve` has no rewrites, which a real host gives these paths.
    await page.route(isPagePath, async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const url = new URL(route.request().url());
      const served = RECEIPT_LINK.test(url.pathname) ? '/join-link.html' : '/';
      await route.fulfill({ response: await route.fetch({ url: new URL(served, url).href }) });
    });
    await page.goto(start);
    if (opensApp) {
      await expect(page.getByTestId('join-screen')).toBeVisible({ timeout: 30_000 });
    }
    await run(page);

    if (problems.length > 0) {
      const report = problems
        .map((p, i) => `${i + 1}. [${p.kind}] ${p.text}${p.where ? `\n   at ${p.where}` : ''}`)
        .join('\n');
      await testInfo.attach('console', { body: report, contentType: 'text/plain' });
      throw new Error(`The page logged ${problems.length} error(s) or warning(s):\n${report}`);
    }
  },
});
