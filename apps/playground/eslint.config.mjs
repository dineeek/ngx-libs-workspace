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
          prefix: 'ngxLibsWorkspace',
          style: 'camelCase'
        }
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'ngx-libs-workspace',
          style: 'kebab-case'
        }
      ],
      '@angular-eslint/prefer-standalone': 'off'
    }
  },
  ...nx.configs['flat/angular-template']
]
