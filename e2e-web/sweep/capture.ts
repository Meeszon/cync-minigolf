import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Page } from '@playwright/test';

import { readScreen } from './read-screen';
import { screenText } from './screen-text';
import { wantsScreen } from './sweep-options';

const SETTLE_MS = 900;
const JPEG_QUALITY = 55;

export function screenCapture(page: Page, dir: string, label: string) {
  let count = 0;
  return async (screen: string) => {
    count += 1;
    if (!wantsScreen(screen)) return;
    await page.waitForTimeout(SETTLE_MS);
    const file = path.join(dir, `${String(count).padStart(2, '0')}-${screen}`);
    await mkdir(dir, { recursive: true });
    await page.screenshot({
      path: `${file}.jpg`,
      type: 'jpeg',
      quality: JPEG_QUALITY,
      scale: 'css',
      animations: 'allow',
    });
    const read = await page.evaluate(readScreen);
    await writeFile(`${file}.txt`, screenText(`${screen} · ${label} · ${page.url()}`, read));
  };
}
