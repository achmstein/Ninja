import { defineConfig } from '@playwright/test'

/**
 * One smoke run per web app (docs/frontend-architecture-plan.md, step 5): each app's built files,
 * served as `vite preview` serves them, open in a browser with the server answering nothing, and
 * nothing may throw on the way. It checks that the app starts, not how it looks (that is the
 * owner's to judge): no screenshots. Build the apps first; `npm run smoke` from src/.
 */
const APPS = [
  { name: 'admin_web', port: 4301 },
  { name: 'pos_web', port: 4302 },
  { name: 'client_web', port: 4303 },
  { name: 'control_web', port: 4304 },
  { name: 'kds_web', port: 4305 },
  { name: 'site_web', port: 4306 },
] as const

export default defineConfig({
  testDir: './smoke',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { headless: true },
  projects: APPS.map((app) => ({
    name: app.name,
    use: { baseURL: `http://localhost:${app.port}` },
  })),
  webServer: APPS.map((app) => ({
    command: `npm run preview -w ${app.name} -- --port ${app.port} --strictPort`,
    url: `http://localhost:${app.port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  })),
})
