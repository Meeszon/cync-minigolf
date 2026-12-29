import { readFile } from 'node:fs/promises';

const part = (name) => readFile(new URL(`${name}.html`, import.meta.url), 'utf8');

const words = (page) =>
  page
    .replace(/(<h1 class="top">|<p class="sub top">)(.*?)</g, '$1<span>$2</span><')
    .replace(
      'Just putt, we count <br />your strokes',
      '<b>Just putt,</b> <br class="after-putt" /><i>we count </i><br class="after-count" /><i>your strokes</i>',
    )
    .replace(/<p>([A-Z][^<]*) <br \/>([^<]*)<\/p>/g, '<p><b>$1</b> <br /><i>$2</i></p>');

export async function addVariants(page) {
  const [shared, even, twoTone, left, scores, picker] = await Promise.all(
    ['shared', 'even', 'two-tone', 'left', 'scores', 'picker'].map(part),
  );
  return words(page)
    .replace(/(<img class="putter"[^>]*>)/, (putter) => putter + scores)
    .replace('</head>', () => `${shared}${even}${twoTone}${left}</head>`)
    .replace('</body>', () => `${picker}</body>`);
}
