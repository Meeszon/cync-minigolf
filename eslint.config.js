// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ArrayExpression > CallExpression[callee.name=/^use[A-Z]/]',
          message:
            'The React Compiler can skip hooks called inside an array literal on re-render. Call each hook on its own line, or use one hook for the list (useSharedValues).',
        },
      ],
    },
  },
  {
    // Node scripts (CommonJS)
    files: ['scripts/**/*.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    ignores: [
      'dist/*',
      '.expo/*',
      '.claude/**',
      'coverage/*',
      'src/theme/fonts/licensed-fonts.generated.ts',
    ],
  },
]);
