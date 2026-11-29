// ESLint for a k6 project. Flat config (ESLint 9).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules/', 'dist/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      // k6 is not Node and not a browser. These are the globals it really gives a script.
      globals: {
        __ENV: 'readonly',
        __VU: 'readonly',
        __ITER: 'readonly',
        open: 'readonly',
        console: 'readonly',
        crypto: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // The mistakes that hurt in load tests:
      // console.log in every iteration floods the terminal and slows the load generator.
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: 'error',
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
      // Tests must not hard-code a host. URLs come from config/environments.ts.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^https?:\\/\\/(localhost|127\\.0\\.0\\.1)/]',
          message: 'No hard-coded hosts. Use baseUrl() from config/environments.ts.',
        },
      ],
    },
  },
  {
    // The one file that is allowed to know hosts.
    files: ['config/environments.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // The Node build script.
    files: ['**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
    rules: { 'no-console': 'off' },
  },
  // Last: switch off every rule that would argue with Prettier about layout.
  prettier,
);
