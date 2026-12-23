import { defineConfig, devices } from '@playwright/test'

const port = 3101
const supabasePort = 54329

/** Signed-in mode against a local stand-in. Builds its own copy in `.next-live`. */
export default defineConfig({
  testDir: 'tests/live',
  outputDir: 'test-results-live',
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node tests/support/fake-supabase.mjs',
      url: `http://localhost:${supabasePort}/health`,
      env: { FAKE_SUPABASE_PORT: String(supabasePort) },
    },
    {
      command: `pnpm exec next build && pnpm exec next start -p ${port}`,
      url: `http://localhost:${port}/login`,
      timeout: 180_000,
      env: {
        RELAY_DIST_DIR: '.next-live',
        NEXT_PUBLIC_RELAY_MODE: 'supabase',
        APP_ORIGIN: `http://localhost:${port}`,
        NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${supabasePort}`,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fake_for_tests',
      },
    },
  ],
})
