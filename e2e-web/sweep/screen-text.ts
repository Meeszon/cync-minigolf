import type { ScreenRead, Word } from './read-screen';

const SAME_LINE_PX = 4;
const WORD_GAP_PX = 14;
const TOUCHING_PX = 1;
const BELOW_LINES = 6;

interface Line {
  y: number;
  words: Word[];
}

function linesOf(words: Word[]): Line[] {
  const lines: Line[] = [];
  for (const word of [...words].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const line = lines.find((l) => Math.abs(l.y - word.y) <= SAME_LINE_PX);
    if (line) line.words.push(word);
    else lines.push({ y: word.y, words: [word] });
  }
  return lines;
}

function lineText(line: Line, height: number) {
  const words = [...line.words].sort((a, b) => a.x - b.x);
  let text = '';
  for (const [i, word] of words.entries()) {
    const gap = i > 0 ? word.x - words[i - 1].right : 0;
    if (i > 0) text += gap > WORD_GAP_PX ? '  |  ' : gap > TOUCHING_PX ? ' ' : '';
    text += word.text;
  }
  const flags = [
    words.some((w) => w.clipped) && 'CLIPPED',
    words.some((w) => w.y < 0 || w.bottom > height) && 'CUT BY VIEWPORT',
  ].filter(Boolean);
  const left = String(words[0].x).padStart(3);
  const right = String(words[words.length - 1].right).padStart(3);
  const where = `${String(line.y).padStart(4)}  ${left}-${right}`;
  return `${where}  ${text}${flags.length ? `   [${flags.join(', ')}]` : ''}`;
}

export function screenText(title: string, read: ScreenRead) {
  const { width, height, words } = read;
  const inView = words.filter((w) => w.bottom > 0 && w.y < height);
  const shown = linesOf(inView.filter((w) => !w.covered));
  const covered = linesOf(inView.filter((w) => w.covered));
  const below = linesOf(words.filter((w) => w.y >= height));
  const out = [`${title}  (${width}x${height})`];
  if (read.pageWidth > width) out.push(`PAGE WIDER THAN PHONE: ${read.pageWidth}px`);
  out.push('', '   y  x-range  text', ...shown.map((l) => lineText(l, height)));
  if (below.length) {
    out.push('', `below the viewport (${below.length} lines):`);
    out.push(...below.slice(0, BELOW_LINES).map((l) => lineText(l, height)));
    if (below.length > BELOW_LINES) out.push(`  … ${below.length - BELOW_LINES} more`);
  }
  if (covered.length) out.push('', `under another layer: ${covered.length} lines`);
  out.push('', 'controls:', ...read.controls.map((c) => `  ${c}`));
  return `${out.join('\n')}\n`;
}
