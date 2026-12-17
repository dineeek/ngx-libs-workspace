import baseConfig from '../../eslint.config.mjs'
import nx from '@nx/eslint-plugin'

export default [
  {
    ignores: ['**/dist', '**/out-tsc']
  },
  ...baseConfig,
  ...nx.configs['flat/angular'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'ngx',
          style: 'camelCase'
        }
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'ngx',
          style: 'kebab-case'
        }
      ],
      '@typescript-eslint/no-explicit-any': 0,
      '@typescript-eslint/no-unused-vars': 0,
      '@angular-eslint/prefer-standalone': 'off'
    }
  },
  ...nx.configs['flat/angular-template']
]
