import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.E2E_WEB_PORT ?? 8093);
// Another server (e.g. `npm run web`) can stand in for the build: E2E_WEB_URL=http://localhost:8081
const url = process.env.E2E_WEB_URL ?? `http://localhost:${port}`;
// CI uses Playwright's own Chromium; locally the installed Chrome (no `playwright install`).
const channel = process.env.E2E_WEB_CHANNEL ?? (process.env.CI ? undefined : 'chrome');
const phone = { ...devices['Pixel 7'], channel, isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: 'e2e-web',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'pixel-9', use: { ...phone, viewport: { width: 412, height: 923 } } },
    { name: 'small-phone', use: { ...phone, viewport: { width: 375, height: 812 } } },
  ],
  webServer: process.env.E2E_WEB_URL
    ? undefined
    : {
        // The shipped static build, with the desk round playing at 20× and the same every time.
        command: `npx expo export --platform web --output-dir dist-e2e && npx expo serve dist-e2e --port ${port}`,
        url,
        env: {
          EXPO_PUBLIC_SIM_SPEED: '20',
          EXPO_PUBLIC_SIM_SEED: '7',
          EXPO_PUBLIC_SIM_JOIN_CODE: '1234',
        },
        timeout: 300_000,
        reuseExistingServer: false,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
