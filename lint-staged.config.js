// Runs on commit (simple-git-hooks). CI runs the full suite; `npm run check` runs it locally.
const fs = require('fs');
const path = require('path');

const quote = (files) => files.map((file) => `"${file}"`).join(' ');
const relative = (file) => path.relative(__dirname, file).split(path.sep).join('/');

// Whole-screen tests take minutes together: on commit they run only when their screen's folder is staged.
function screenTests(dir = 'src/screens') {
  return fs.readdirSync(path.join(__dirname, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return screenTests(file);
    return /-screen.*\.test\.tsx$/.test(entry.name) ? [file] : [];
  });
}

const screenOf = (file) => file.split('/').slice(0, 3).join('/');

module.exports = {
  '*': (files) => [
    `prettier --write --ignore-unknown ${quote(files)}`,
    ...lintAndTest(files.filter((file) => /\.(ts|tsx|js|mjs|cjs)$/.test(file))),
  ],
};

function lintAndTest(code) {
  if (code.length === 0) return [];
  const commands = [
    `eslint --no-warn-ignored ${quote(code)}`,
    'tsc --noEmit --incremental --tsBuildInfoFile node_modules/.cache/tsc/tsbuildinfo',
  ];
  const source = code.filter((file) => relative(file).startsWith('src/'));
  if (source.length > 0) {
    const touched = new Set(source.map(relative).map(screenOf));
    const skipped = screenTests().filter((test) => !touched.has(screenOf(test)));
    const ignore = ['/node_modules/', ...skipped.map((test) => path.basename(test))];
    commands.push(
      `jest --bail --passWithNoTests --testPathIgnorePatterns ${quote(ignore)} --findRelatedTests ${quote(source)}`,
    );
  }
  return commands;
}
