// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

const noDevTools = {
  group: ['@/dev', '@/dev/*'],
  message: 'Product code does not import the dev tools (src/dev).',
};
const onlyTheSeam = {
  group: [
    '@/backend/fake-backend',
    '@/backend/dev-controls',
    '@/round/simulator',
    '@/round/simulator/*',
    '@/order/fake-order-service',
  ],
  message:
    'Product code sees services only through @/backend; fakes and their controls stay behind it.',
};
const oneHapticsHome = {
  name: 'expo-haptics',
  message: 'Haptics go through @/components/motion/haptics, the one place that calls expo-haptics.',
};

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
    // The dev tools stay out of the product: only they and their routes import them. Haptics
    // have one home.
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/dev/**',
      'src/app/dev/**',
      'src/backend/**',
      'src/round/simulator/**',
      'src/order/fake-order-service*',
      'src/stats/venue-history.ts',
      'src/**/*.test.{ts,tsx}',
      'src/testing/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [oneHapticsHome], patterns: [noDevTools, onlyTheSeam] },
      ],
    },
  },
  {
    files: [
      'src/backend/**',
      'src/round/simulator/**',
      'src/order/fake-order-service*',
      'src/stats/venue-history.ts',
      'src/**/*.test.{ts,tsx}',
      'src/testing/**',
    ],
    ignores: ['src/dev/**', 'src/app/dev/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [oneHapticsHome], patterns: [noDevTools] }],
    },
  },
  {
    files: ['src/dev/**', 'src/app/dev/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [oneHapticsHome] }],
    },
  },
  {
    files: ['src/components/motion/haptics.ts', 'src/components/motion/haptics.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noDevTools] }],
    },
  },
  {
    // The root layout mounts the dev tools through their one entry point.
    files: ['src/app/_layout.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [oneHapticsHome],
          patterns: [
            {
              group: ['@/dev/*', '!@/dev/dev-tools'],
              message: 'The root layout mounts the dev tools through @/dev/dev-tools only.',
            },
          ],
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
