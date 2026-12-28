import { expect, type Locator } from '@playwright/test';

import { tap } from './tap';

export async function closeOrderHelp(order: Locator) {
  const gotIt = order.getByRole('button', { name: 'Got it' });
  await expect(gotIt).toBeInViewport();
  await tap(gotIt);
  await expect(gotIt).not.toBeInViewport();
}
