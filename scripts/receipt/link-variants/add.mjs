import { readFile } from 'node:fs/promises';

const file = (name) => readFile(new URL(name, import.meta.url), 'utf8');

const PUTT = /<div class="art putt"[\s\S]*?<\/div>/;

export async function addVariants(page) {
  if (!PUTT.test(page)) throw new Error('join-link.html has no putt picture');
  const [picker, fold] = await Promise.all(['picker.html', 'fold.html'].map(file));
  const [style] = fold.match(/<style>[\s\S]*?<\/style>/);
  const [picture] = fold.match(/<div[\s\S]*?<\/div>/);
  return page
    .replace(PUTT, (own) => own + picture)
    .replace('</head>', () => `${style}</head>`)
    .replace('</body>', () => `${picker}</body>`);
}
