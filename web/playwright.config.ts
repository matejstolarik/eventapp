import { defineConfig, devices } from '@playwright/test'

// Task 114: APP_URL = run against the live app (no dev server, no service worker)
const APP = process.env.APP_URL

export default defineConfig({
  testDir: '../tests/playwright',
  outputDir: '../docs/tasks/023',
  use: {
    baseURL: APP ?? 'http://localhost:5173/',
    serviceWorkers: APP ? 'block' : 'allow',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 5'] }
    }
  ],
  webServer: APP ? undefined : {
    command: 'npm run dev',
    url: 'http://localhost:5173/',
    cwd: '.',
    reuseExistingServer: !process.env.CI,
    timeout: 60000
  }
})
