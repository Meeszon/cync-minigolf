import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Page } from '@playwright/test';

const COLOURS = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

export function pageProblems(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(`[console.${message.type()}] ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`[pageerror] ${error.stack ?? error.message}`));
  return async (dir: string, failure?: unknown) => {
    if (failure) {
      const message = String(failure).replace(COLOURS, '').split('\n').slice(0, 4).join('\n');
      problems.push(`[sweep stopped at ${page.url()}] ${message}`);
    }
    if (!problems.length) return;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'problems.txt'), `${problems.join('\n\n')}\n`);
  };
}
