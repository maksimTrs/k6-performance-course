// Lint, format, pre-commit
// Install:  npm install                                   (once, in this folder)
// Lint:     npx eslint -c 07_eslint.config.mjs 07_bad_example.ts     (shows 5 problems)
//           npx eslint -c 07_eslint.config.mjs 05_typed_api.ts       (clean)
// Format:   npx prettier --check .          npx prettier --write .
// Hook:     see 07_pre-commit.sh
// In a real project this file is named eslint.config.mjs and ESLint finds it by itself.
// The full version is framework/eslint.config.mjs.

// --- keep
// Already in the start file. Not typed on camera.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

// ---
// A linter reads the code without running it and reports patterns that
// are known to cause trouble. In a load test a mistake is expensive:
// you find it twenty minutes into a run. A linter finds it in a second.
// We start from two ready-made rule sets: plain JavaScript and TypeScript.
export default tseslint.config(
  { ignores: ['node_modules/', 'dist/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],

    // ---
    // ESLint assumes a browser or Node. k6 is neither, so we list the
    // globals k6 really has. Without this, every __ENV and open() is
    // reported as "not defined" and people switch the linter off.
    // Just as useful is what is NOT listed: use `window`, `process` or
    // `fetch` in a k6 script and the linter tells you they do not exist.
    languageOptions: {
      globals: {
        __ENV: 'readonly',
        __VU: 'readonly',
        __ITER: 'readonly',
        open: 'readonly',
        console: 'readonly',
      },
    },

    rules: {
      // ---
      // Rules for k6 habits. console.log in the test function prints once
      // per iteration: at 500 requests a second it floods the terminal and
      // slows the load generator. info, warn and error stay allowed, for the
      // one line you print in setup().
      // eqeqeq forbids ==, because a status of "200" (text) == 200 is true.
      'no-console': ['warn', { allow: ['info', 'warn', 'error'] }],
      eqeqeq: 'error',

      // ---
      // Old tutorials are full of imports that k6 v2 removed or replaced.
      // This rule names each one and says what to use instead, so nobody
      // has to remember.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'k6/experimental/redis', message: 'Removed in k6 v2. Use k6/x/redis.' },
            { name: 'k6/experimental/websockets', message: 'Use the stable k6/websockets.' },
            { name: 'k6/ws', message: 'Legacy API. Use k6/websockets.' },
          ],
        },
      ],

      // ---
      // The framework rule, enforced by a machine: no host name in a test.
      // The selector matches any text that starts with http://localhost.
      // URLs come from the environment config.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^https?:\\/\\/(localhost|127\\.0\\.0\\.1)/]',
          message: 'No hard-coded hosts. Use baseUrl() from config/environments.ts.',
        },
      ],
    },
  },

  // ---
  // Exceptions are written down, not hidden in "disable" comments.
  // Exactly one file may contain host names: the environment config.
  // And the build script is a Node program, so it gets Node's globals.
  { files: ['04_environment_config.ts'], rules: { 'no-restricted-syntax': 'off' } },
  { files: ['**/*.mjs'], languageOptions: { globals: { console: 'readonly', process: 'readonly' } } },

  // ---
  // Prettier formats the code: quotes, commas, line length. One style, no
  // discussion in code review. This last entry switches OFF every ESLint
  // rule about layout, so the two tools never give opposite orders.
  // It must be the last item in the list.
  prettier,
);
