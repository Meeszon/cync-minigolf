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
    '@/backend/fake-data',
    '@/backend/fake-data/*',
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
const oneCanvasHome = {
  selector:
    "ImportDeclaration[source.value='@shopify/react-native-skia'] > ImportSpecifier[imported.name='Canvas']",
  message:
    'Canvas comes from @/components/skia-canvas, which lets the web drop the WebGL contexts of screens out of sight.',
};
const MAX_LINES = 300;
const longFilesNotYetSplit = {
  'src/domain/game-state.test.ts': 897,
  'src/round/simulator/simulator.ts': 554,
  'src/order/order-store.test.ts': 471,
  'src/components/scores/score-grid.tsx': 426,
  'src/round/simulator/simulator-controls.test.ts': 444,
  'src/dev/dev-panel.tsx': 400,
  'src/dev/strip-actions.tsx': 393,
  'src/round/round-store.test.ts': 376,
  'src/domain/game-state.ts': 362,
  'src/round/simulator/simulator-round-service.test.ts': 340,
  'src/components/dial/ball-dial.tsx': 322,
  'src/dev/dev-ui.tsx': 325,
  'src/round/round-store.ts': 322,
};
const maxLines = (max) => ['error', { max, skipBlankLines: false, skipComments: false }];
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
        oneCanvasHome,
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
        oneCanvasHome,
        ...wordsFromTheCatalogue,
      ],
    },
  },
  {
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
    // Last, so it wins for src/domain.
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [oneHapticsHome], patterns: [noDevTools, onlyTheSeam, domainStaysPure] },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': ['error', { basePath: __dirname, zones: layers }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'scripts/**/*.{js,mjs}', 'e2e-web/**/*.ts'],
    ignores: ['src/copy/*.ts'],
    rules: { 'max-lines': maxLines(MAX_LINES) },
  },
  ...Object.entries(longFilesNotYetSplit).map(([file, max]) => ({
    files: [file],
    rules: { 'max-lines': maxLines(max) },
  })),
  {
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
