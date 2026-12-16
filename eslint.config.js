// https://docs.expo.dev/guides/using-eslint/
const fs = require('fs');
const path = require('path');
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
    '@/backend/fake-network',
    '@/backend/dev-controls',
    '@/round/simulator',
    '@/round/simulator/*',
    '@/order/fake-order-service',
    '@/stats/fake-stats-service',
  ],
  message:
    'Product code sees services only through @/backend; fakes and their controls stay behind it.',
};
const hooksOutsideArrays = {
  selector: 'ArrayExpression > CallExpression[callee.name=/^use[A-Z]/]',
  message:
    'The React Compiler can skip hooks called inside an array literal on re-render. Call each hook on its own line, or use one hook for the list (useSharedValues).',
};
// Worklet callbacks: the 'worklet' directive, the Reanimated hooks and the gesture callbacks.
const worklet = [
  ':function[body.body.0.directive="worklet"]',
  'CallExpression[callee.name=/^use(AnimatedStyle|AnimatedProps|DerivedValue|FrameCallback|AnimatedReaction)$/] > :function',
  'CallExpression[callee.property.name=/^on(Begin|Start|Update|Change|End|Finalize|Touches[A-Z][a-z]+)$/] > :function',
].join(', ');
const noWorkletDefaults = {
  selector: `:matches(${worklet}) > :matches(AssignmentPattern, ObjectPattern, ArrayPattern) AssignmentPattern, :matches(${worklet}) > AssignmentPattern`,
  message:
    'No default parameters in a worklet: on the UI thread they run before its closure is unpacked, and reading the closure there crashes the app.',
};
const ariaState = {
  selector: 'JSXAttribute[name.name="accessibilityState"]',
  message:
    'Use aria-selected, aria-checked, aria-disabled: the web drops accessibilityState, native reads both.',
};
const noFlexZero = {
  selector: 'Property[key.name="flex"][value.value=0]',
  message:
    'No flex: 0. The web reads it as a zero flex basis, which drops the width; leave flex out.',
};
const wordsFromTheCatalogue = [
  {
    selector: 'JSXText[value=/[A-Za-z]/]',
    message: 'User-facing words come from the copy catalogue (@/copy), not JSX text.',
  },
  {
    selector:
      'JSXAttribute[name.name=/^(accessibilityLabel|accessibilityHint|label|title|line|placeholder)$/] > Literal[value=/[A-Za-z]/]',
    message: 'User-facing words come from the copy catalogue (@/copy), not string props.',
  },
];
const oneHapticsHome = {
  name: 'expo-haptics',
  message: 'Haptics go through @/components/motion/haptics, the one place that calls expo-haptics.',
};
const domainStaysPure = {
  group: [
    'react',
    'react/*',
    'react-dom',
    'react-dom/*',
    'react-native',
    'react-native/*',
    'react-native-*',
    '@react-native*/*',
    'zustand',
    'zustand/*',
    'expo',
    'expo/*',
    'expo-*',
    '@expo/*',
    '@shopify/*',
  ],
  message: 'src/domain is pure game rules: no React, React Native, Expo or zustand.',
};

const screenFolders = fs
  .readdirSync(path.join(__dirname, 'src/screens'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const layers = [
  ...screenFolders.map((screen) => ({
    target: `./src/screens/${screen}`,
    from: './src/screens',
    except: [`./${screen}`],
    message:
      'Screens never import other screens: move what both use to src/components (or src/domain for logic).',
  })),
  {
    target: './src/components',
    from: ['./src/screens', './src/app', './src/navigation'],
    message:
      'Components are generic: they never import screens, routes or navigation; screens pass what they need as props.',
  },
  {
    target: './src/navigation',
    from: ['./src/screens', './src/app'],
    message: 'Navigation holds page state only; it never imports screens or routes.',
  },
  {
    target: './src/domain',
    from: [
      './src/app',
      './src/screens',
      './src/navigation',
      './src/components',
      './src/theme',
      './src/round',
      './src/order',
      './src/stats',
      './src/backend',
      './src/venue/venue-store.ts',
      './src/venue/course-store.ts',
      './src/venue/app-course.ts',
      './src/venue/use-venue-features.ts',
    ],
    message: 'src/domain is pure game rules: no UI, theme, navigation, feature services or stores.',
  },
];

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        hooksOutsideArrays,
        noWorkletDefaults,
        ariaState,
        noFlexZero,
      ],
    },
  },
  {
    files: ['src/screens/**/*.tsx', 'src/components/**/*.tsx'],
    ignores: ['src/**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        hooksOutsideArrays,
        noWorkletDefaults,
        ariaState,
        noFlexZero,
        ...wordsFromTheCatalogue,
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
      'src/stats/fake-stats-service*',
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
      'src/stats/fake-stats-service*',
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
    // Last, so it wins for src/domain: it repeats the product rules and adds the packages.
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [oneHapticsHome], patterns: [noDevTools, onlyTheSeam, domainStaysPure] },
      ],
    },
  },
  {
    // The layers, by resolved path, so `@/…` and `../…` imports are both caught.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': ['error', { basePath: __dirname, zones: layers }],
    },
  },
  {
    // Node scripts (CommonJS)
    files: ['scripts/**/*.js', 'eslint.config.js', 'lint-staged.config.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    ignores: [
      'dist/*',
      'dist-e2e/*',
      'test-results/*',
      'playwright-report/*',
      '.expo/*',
      '.claude/**',
      'coverage/*',
      'src/theme/fonts/licensed-fonts.generated.ts',
    ],
  },
]);
