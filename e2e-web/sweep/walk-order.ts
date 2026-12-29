import type { Locator } from '@playwright/test';

import { expect } from '../app-test';
import { closeOrderHelp } from '../order-help';
import { tap } from '../tap';
import { SWEEP_DATA } from './sweep-options';
import type { Walk } from './walk';

const CARD = [
  ['Card number', '4242424242424242'],
  ['Expiry, month and year', '1230'],
  ['Security code', '123'],
  ['ZIP code', '94110'],
] as const;

const DELIVERED_MS = 20_000;

export async function orderAndCheckout({ app, shot, button }: Walk) {
  const order = app.getByTestId('order-screen');
  await tap(app.getByTestId('round-screen').getByRole('tab', { name: /^Order food and drinks/ }));
  await expect(order).toBeVisible();
  if (SWEEP_DATA === 'demo') await closeOrderHelp(order);
  await shot('order');
  const adds = order.getByRole('button', { name: /^Add / });
  if ((await adds.count()) === 0) {
    await tap(order.getByTestId('nav-centre'));
    return;
  }
  await tap(adds.first());
  if (SWEEP_DATA === 'one') await shot('order-added-one');
  await tap(adds.first());
  await shot('order-added');
  if (SWEEP_DATA === 'worst') {
    for (const i of [1, 2, 3]) {
      await adds.nth(i).evaluate((button) => button.scrollIntoView({ block: 'center' }));
      await tap(adds.nth(i));
    }
    await shot('order-added-more');
  }
  await tap(order.getByRole('button', { name: /^View order/ }));
  await shot('your-order');
  await tap(app.getByTestId('order-place'));
  await expect(button('Add card')).toBeVisible();
  for (const [label, value] of CARD) {
    const field = app.getByRole('textbox', { name: label, exact: true });
    await tap(field);
    await field.pressSequentially(value);
  }
  await shot('add-a-card');
  await tap(button('Add card'));
  await shot('your-order-card');
  await tap(app.getByTestId('order-place'));
  const receipt = order.getByRole('button', { name: /^Receipt,/ });
  const tab = order.getByRole('button', { name: /^Your tab,/ });
  await expect(receipt.or(tab).first()).toBeVisible();
  await shot('order-placed');
  if (await receipt.isVisible()) {
    await tapSettled(receipt);
    await shot('receipt');
    await tap(button('Done'));
  }
  await expect(tab).toBeVisible({ timeout: DELIVERED_MS });
  await shot('order-delivered');
  await tapSettled(tab);
  await shot('your-tab');
  await tap(app.getByTestId('tab-close'));
  await shot('close-tab');
  await tap(app.getByTestId('tab-pay'));
  await expect(app.getByTestId('tab-done')).toBeVisible();
  await shot('tab-closed');
  await tap(app.getByTestId('tab-done'));
  const back = order.getByTestId('nav-centre');
  if (await back.isVisible()) await tap(back);
}

async function tapSettled(target: Locator) {
  // A status tile is swapped for a new one as the order moves on; the old one can go mid-tap.
  await tap(target).catch(() => tap(target));
}
