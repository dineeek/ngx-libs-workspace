import { defineConfig, devices } from '@playwright/test'
import { join } from 'path'

const workspaceRoot = join(__dirname, '../..')
const outputRoot = join(workspaceRoot, 'dist/.playwright/playground-e2e')
const port = 4300
const externalBaseURL = process.env['PLAYWRIGHT_BASE_URL']
const baseURL = externalBaseURL ?? `http://localhost:${port}/`
const isCI = !!process.env['CI']

export default defineConfig({
  testDir: './src',
  outputDir: join(outputRoot, 'results'),
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [
    [isCI ? 'github' : 'list'],
    ['html', { open: 'never', outputFolder: join(outputRoot, 'report') }]
  ],
  use: {
    baseURL,
    trace: 'on-first-retry'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: externalBaseURL
    ? undefined
    : {
        command: `pnpm nx serve playground --port=${port}`,
        cwd: workspaceRoot,
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 120_000
      }
})
