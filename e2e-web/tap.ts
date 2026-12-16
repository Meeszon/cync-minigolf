import { expect, type Locator } from '@playwright/test';

const SETTLE_MS = 8_000;

// An invisible layer on top swallows a tap without any error, so check what a finger would hit.
export async function tap(target: Locator) {
  await expect(target).toBeVisible();
  await target.scrollIntoViewIfNeeded();
  await expect
    .poll(() => target.evaluate(hitTest, 'centre'), {
      timeout: SETTLE_MS,
      message: `Tap blocked: ${target}`,
    })
    .toBe('hit');
  const box = await target.boundingBox();
  if (!box) throw new Error(`Tap target vanished: ${target}`);
  await target.page().touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

export async function expectOnTop(screen: Locator) {
  await expect(screen).toBeInViewport();
  const page = screen.page();
  const phone = page.viewportSize()?.width;
  // A page wider than the phone lets mobile Chrome zoom and pan the app under the finger.
  await expect
    .poll(() => page.evaluate(() => window.innerWidth), {
      timeout: SETTLE_MS,
      message: `${screen}: the page is wider than the phone (layout viewport vs ${phone} px)`,
    })
    .toBe(phone);
  await expect
    .poll(() => screen.evaluate(hitTest, 'viewport'), { message: `Not on top: ${screen}` })
    .toBe('hit');
}

function hitTest(element: Element, at: string) {
  const box = element.getBoundingClientRect();
  const x = at === 'centre' ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = at === 'centre' ? box.top + box.height / 2 : window.innerHeight / 2;
  const top = document.elementFromPoint(x, y);
  if (top && (top === element || element.contains(top))) return 'hit';
  const describe = (node: Element) => {
    const parts = [node.tagName.toLowerCase()];
    for (const name of ['data-testid', 'role', 'aria-label', 'id']) {
      const value = node.getAttribute(name);
      if (value) parts.push(`${name}="${value}"`);
    }
    let opacity = 1;
    for (let n: Element | null = node; n; n = n.parentElement) {
      opacity *= Number(getComputedStyle(n).opacity);
    }
    parts.push(`seen opacity ${Number(opacity.toFixed(2))}`);
    return parts.join(' ');
  };
  const stack: string[] = [];
  for (const node of document.elementsFromPoint(x, y)) {
    if (node === element || stack.length === 4) break;
    stack.push(describe(node));
  }
  const scrolled = window.scrollY ? `; the page is scrolled ${Math.round(window.scrollY)} px` : '';
  return `${describe(element)} at (${Math.round(x)}, ${Math.round(y)}) is under: ${stack.join(' > ') || 'nothing'}${scrolled}`;
}
