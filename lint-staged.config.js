// Runs on commit (simple-git-hooks): only the staged files, in seconds. CI typechecks and tests everything.
const quote = (files) => files.map((file) => `"${file}"`).join(' ');

module.exports = {
  '*': (files) => {
    const code = files.filter((file) => /\.(ts|tsx|js|mjs|cjs)$/.test(file));
    return [
      `prettier --write --ignore-unknown ${quote(files)}`,
      ...(code.length > 0 ? [`eslint --no-warn-ignored ${quote(code)}`] : []),
    ];
  },
};
