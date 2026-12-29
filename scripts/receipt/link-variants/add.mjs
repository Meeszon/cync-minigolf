import { readFile } from 'node:fs/promises';

const file = (name, encoding) => readFile(new URL(name, import.meta.url), encoding);

const PUTT = /<div class="art putt"[\s\S]*?<\/div>/;

export async function addVariants(page) {
  if (!PUTT.test(page)) throw new Error('join-link.html has no putt picture');
  const [picker, rings, counter, box] = await Promise.all([
    file('picker.html', 'utf8'),
    file('rings.html', 'utf8'),
    file('counter.html', 'utf8'),
    file('case.webp', 'base64'),
  ]);
  const takes = rings + counter.replace('case.webp', `data:image/webp;base64,${box}`);
  const styles = takes.match(/<style>[\s\S]*?<\/style>/g).join('');
  const pictures = takes.match(/<div[\s\S]*?<\/div>/g).join('');
  return page
    .replace(PUTT, (own) => own + pictures)
    .replace('</head>', () => `${styles}</head>`)
    .replace('</body>', () => `${picker}</body>`);
}
