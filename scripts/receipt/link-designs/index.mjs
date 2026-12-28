import { readFile } from 'node:fs/promises';

const DESIGNS = [
  { id: '1', name: 'List', file: null },
  { id: '2', name: 'The hole', file: '2.html' },
  { id: '3', name: 'Sentences', file: '3.html' },
];

const STYLE = /<style id="design">[\s\S]*?<\/style>/;
const MAIN = /<main>[\s\S]*?<\/main>/;

const SWITCHER_STYLE = `<style>
.prototype { position: absolute; top: 14px; right: 10px; display: flex; padding: 3px; border-radius: 9px; background: #000; font: 600 13px/28px ui-monospace, monospace; }
.prototype a { position: relative; width: 30px; border-radius: 6px; color: #fff; text-align: center; text-decoration: none; }
.prototype a::after { content: ''; position: absolute; inset: -8px 0; }
.prototype a[aria-current] { background: #ffd84d; color: #000; }
</style>`;

const switcher = (
  current,
) => `${SWITCHER_STYLE}<nav class="prototype" aria-label="Prototype designs">
${DESIGNS.map(({ id, name }) => `<a href="?design=${id}" aria-label="Design ${id}, ${name}"${id === current ? ' aria-current="true"' : ''}>${id}</a>`).join('')}
</nav>`;

export async function withDesign(page, asked) {
  const design = DESIGNS.find(({ id }) => id === asked) ?? DESIGNS[0];
  let designed = page;
  if (design.file) {
    const fragment = await readFile(new URL(design.file, import.meta.url), 'utf8');
    for (const part of [STYLE, MAIN]) {
      const [replacement] = fragment.match(part);
      designed = designed.replace(part, () => replacement);
    }
  }
  return designed.replace('</body>', () => `${switcher(design.id)}</body>`);
}
