import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests: the real app in a real browser, in demo mode (no database), so they run anywhere.
 * Run with `npm run e2e`. Locally, PW_CHROMIUM_PATH can point at an installed Chrome/Chromium.
 */
const executablePath = process.env.PW_CHROMIUM_PATH

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4174',
    trace: 'off',
    ...devices['Pixel 7'],
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // empty Supabase settings = demo mode, even if you have a local .env
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
})
