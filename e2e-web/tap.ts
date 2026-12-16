import { expect, type Locator } from '@playwright/test';

/** How long a layer may sit over the target (a glide finishing) before it counts as blocking. */
const SETTLE_MS = 3_000;

/**
 * Taps with a finger at the target's centre, after checking the target is what a finger there
 * would hit: an invisible layer on top swallows the tap without any error.
 */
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

/** The page is up and on top: a finger in the middle of the viewport lands on it. */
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

/** Runs in the page: what a finger at the point would hit, `hit` when it is the element. */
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
    // Opacity as seen: a layer can be fully transparent through an ancestor.
    let opacity = 1;
    for (let n: Element | null = node; n; n = n.parentElement) {
      opacity *= Number(getComputedStyle(n).opacity);
    }
    parts.push(`seen opacity ${Number(opacity.toFixed(2))}`);
    return parts.join(' ');
  };
  // The layers at the point, top first, down to the target or the page under it.
  const stack: string[] = [];
  for (const node of document.elementsFromPoint(x, y)) {
    if (node === element || stack.length === 4) break;
    stack.push(describe(node));
  }
  const scrolled = window.scrollY ? `; the page is scrolled ${Math.round(window.scrollY)} px` : '';
  return `${describe(element)} at (${Math.round(x)}, ${Math.round(y)}) is under: ${stack.join(' > ') || 'nothing'}${scrolled}`;
}
