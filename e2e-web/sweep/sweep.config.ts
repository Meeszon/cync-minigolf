import path from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { PAR_CODE } from '../join-code';
import { OUTPUT_DIR, SWEEP_DATA } from './sweep-options';

const port = Number(process.env.SWEEP_PORT ?? 8094);
const url = `http://localhost:${port}`;
const build = path.join(OUTPUT_DIR, 'web-build');

export default defineConfig({
  testDir: '.',
  testMatch: '*.sweep.ts',
  outputDir: path.join(OUTPUT_DIR, 'test-results'),
  globalSetup: './clear-output.ts',
  globalTeardown: './write-index.ts',
  fullyParallel: true,
  retries: 0,
  workers: 2,
  timeout: 10 * 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    ...devices['Pixel 7'],
    channel: 'chrome',
    isMobile: true,
    hasTouch: true,
    baseURL: url,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `npx expo export --platform web --output-dir "${build}" && npx expo serve "${build}" --port ${port}`,
    cwd: path.resolve(__dirname, '../..'),
    url,
    env: {
      EXPO_PUBLIC_FAKE_DATA: SWEEP_DATA,
      EXPO_PUBLIC_SIM_SPEED: SWEEP_DATA === 'one' ? '5' : '20',
      EXPO_PUBLIC_SIM_SEED: '7',
      EXPO_PUBLIC_SIM_JOIN_CODE: PAR_CODE,
    },
    timeout: 300_000,
    reuseExistingServer: false,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
