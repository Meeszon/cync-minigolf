export interface Word {
  text: string;
  x: number;
  y: number;
  right: number;
  bottom: number;
  clipped: boolean;
  covered: boolean;
}

export interface ScreenRead {
  width: number;
  height: number;
  pageWidth: number;
  words: Word[];
  controls: string[];
}

export function readScreen(): ScreenRead {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const seenOpacity = (element: Element) => {
    let opacity = 1;
    for (let n: Element | null = element; n; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (style.visibility === 'hidden' || style.display === 'none') return 0;
      opacity *= Number(style.opacity);
    }
    return opacity;
  };
  const clipBoxOf = (element: Element) => {
    let box = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    for (let n: Element | null = element; n; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      if (/auto|scroll/.test(style.overflowX + style.overflowY)) break;
      const r = n.getBoundingClientRect();
      box = {
        left: Math.max(box.left, r.left),
        top: Math.max(box.top, r.top),
        right: Math.min(box.right, r.right),
        bottom: Math.min(box.bottom, r.bottom),
      };
    }
    return box;
  };
  const words: Word[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    const content = node.textContent ?? '';
    if (!element || !content.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(element.tagName)) continue;
    if (seenOpacity(element) < 0.05) continue;
    const clip = clipBoxOf(element);
    if (clip.right - clip.left <= 2 || clip.bottom - clip.top <= 2) continue;
    const range = document.createRange();
    for (const match of content.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const r = range.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right <= 0 || r.left >= width) continue;
      if (r.right <= clip.left || r.left >= clip.right) continue;
      if (r.bottom <= clip.top || r.top >= clip.bottom) continue;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      words.push({
        text: match[0],
        x: Math.round(r.left),
        y: Math.round(r.top),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
        clipped:
          r.left < clip.left - 1 ||
          r.right > clip.right + 1 ||
          r.top < clip.top - 1 ||
          r.bottom > clip.bottom + 1,
        covered:
          r.top >= 0 &&
          r.bottom <= height &&
          !!top &&
          top !== element &&
          !element.contains(top) &&
          !top.contains(element),
      });
    }
  }
  const controls = [...document.querySelectorAll('button, a, [role=button], [role=tab], input')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.right > 0 && r.left < width && r.bottom > 0 && r.top < height)) {
        return false;
      }
      const x = Math.min(Math.max(r.left + r.width / 2, 0), width - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), height - 1);
      const top = document.elementFromPoint(x, y);
      return !!top && (el.contains(top) || top.contains(el)) && seenOpacity(el) >= 0.05;
    })
    .map((el) => {
      const name =
        el.getAttribute('aria-label') ??
        (el instanceof HTMLInputElement ? `${el.placeholder} [${el.value}]` : el.textContent);
      const role = el.getAttribute('role') ?? el.tagName.toLowerCase();
      const off = el.getAttribute('aria-disabled') === 'true' ? ' (disabled)' : '';
      return `${role}: ${(name ?? '').trim().replace(/\s+/g, ' ')}${off}`;
    });
  return {
    width,
    height,
    pageWidth: document.documentElement.scrollWidth,
    words,
    controls: [...new Set(controls)],
  };
}
