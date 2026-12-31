// 역할: 코딩 규약 중 자동으로 검사할 수 있는 항목을 정한다.
import javascript from '@eslint/js';

const BROWSER_GLOBALS = [
  'document',
  'window',
  'matchMedia',
  'addEventListener',
  'console',
  'setTimeout',
  'clearTimeout',
  'localStorage',
  'sessionStorage',
  'Image',
  'AudioContext',
  'AudioBufferSourceNode',
  'GainNode',
  'fetch',
  'performance',
  'URL',
  'location',
  'navigator',
];

export default [
  javascript.configs.recommended,
  {
    languageOptions: {
      globals: Object.fromEntries(BROWSER_GLOBALS.map((name) => [name, 'readonly'])),
    },
    rules: {
      'id-length': ['error', { min: 2, exceptions: ['x', 'y', '_'] }],
      'max-depth': ['error', 3],
      'max-lines-per-function': ['error', { max: 30, skipBlankLines: true, skipComments: true }],
      'no-nested-ternary': 'error',
      'prefer-const': 'error',
      eqeqeq: 'error',
    },
  },
];
