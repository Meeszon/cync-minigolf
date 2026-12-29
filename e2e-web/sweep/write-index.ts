import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { OUTPUT_DIR, SWEEP_DATA } from './sweep-options';

const SWEPT = /^\d+x\d+[\\/]/;

export default async function writeIndex() {
  const files = (await readdir(OUTPUT_DIR, { recursive: true }))
    .filter((file) => SWEPT.test(file) && /\.(jpg|txt)$/.test(file))
    .map((file) => file.replaceAll('\\', '/'))
    .sort();
  const problems = files.filter((file) => file.endsWith('/problems.txt'));
  const lines = [
    `Sweep of the ${SWEEP_DATA} data, ${new Date().toISOString()}: ${files.length} files. Each screen has a .txt (its text as rendered, by line) and a .jpg; problems.txt has a walk's console errors and where it stopped.`,
    problems.length
      ? `Problems in: ${problems.join(', ')}`
      : 'No problems.txt: no walk logged an error.',
    '',
    ...files,
  ];
  await writeFile(path.join(OUTPUT_DIR, 'index.txt'), `${lines.join('\n')}\n`);
}
