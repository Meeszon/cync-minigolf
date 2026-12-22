import type { Locator, Page } from '@playwright/test';

export interface Walk {
  app: Page;
  shot: (screen: string) => Promise<void>;
  button: (name: string | RegExp) => Locator;
}

export const walkOn = (app: Page, shot: Walk['shot']): Walk => ({
  app,
  shot,
  button: (name) => app.getByRole('button', { name, exact: true }),
});
