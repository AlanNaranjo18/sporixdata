import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // El dominio es TypeScript puro: sin React, Zustand, navegador ni otras capas.
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...[
          'window',
          'document',
          'navigator',
          'localStorage',
          'sessionStorage',
          'fetch',
          'XMLHttpRequest',
          'location',
          'history',
          'alert',
          'confirm',
        ].map((name) => ({ name, message: 'src/domain no usa APIs del navegador.' })),
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/domain no puede importar React.' },
            { name: 'react-dom', message: 'src/domain no puede importar React.' },
            { name: 'zustand', message: 'src/domain no puede importar Zustand.' },
          ],
          patterns: [
            {
              group: ['react/*', 'react-dom/*', 'zustand/*'],
              message: 'src/domain es TypeScript puro.',
            },
            {
              group: [
                '@/storage',
                '@/storage/*',
                '@/store',
                '@/store/*',
                '@/features',
                '@/features/*',
                '@/export',
                '@/export/*',
                '@/components',
                '@/components/*',
                '@/lib',
                '@/lib/*',
                '@/app',
                '@/app/*',
              ],
              message: 'src/domain no importa nada fuera de sí mismo.',
            },
            {
              group: ['../../*', '!../../domain', '!../../domain/*'],
              message: 'src/domain no importa nada fuera de sí mismo.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
