import { defineConfig, devices } from '@playwright/test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { API, API_PORT, SITE, SITE_PORT } from './e2e/ports.ts';

// Playwright loads this file in the runner and in every worker; the first load creates the
// temp DB directory and workers inherit it through the environment.
const existingDbDir = process.env.E2E_DB_DIR;
const dbDir = existingDbDir ?? mkdtempSync(join(tmpdir(), 'portfolio-e2e-'));
if (existingDbDir === undefined) {
  process.env.E2E_DB_DIR = dbDir;
  process.on('exit', () => {
    try {
      rmSync(dbDir, { recursive: true, force: true });
    } catch {
      // Best effort: the directory lives in the OS temp folder, never in the repo.
    }
  });
}
const dbPath = join(dbDir, 'e2e.db');

// Generated stand-in: the real CV holds the owner's phone number.
const resumeDir = join(dbDir, 'resume');
if (existingDbDir === undefined) {
  mkdirSync(resumeDir, { recursive: true });
  writeFileSync(join(resumeDir, 'cv.pdf'), '%PDF-1.4\n% e2e fixture\n%%EOF\n');
}

// Never adopt a server that is already listening: a dev API with the real .env would make the
// results wrong and could touch a dev database. Opt in explicitly with E2E_REUSE=1.
const reuseServers = process.env.E2E_REUSE === '1';

// CI on Linux runs the same suite against real `wrangler dev`; it crashes on some Windows builds.
const edgeServer =
  process.env.E2E_EDGE === 'wrangler'
    ? `wrangler dev --port ${SITE_PORT}`
    : `node edge-emulator/server.ts --port ${SITE_PORT}`;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? undefined : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: SITE, trace: 'on-first-retry' },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'webkit-desktop',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
    // Opt-in (nightly): E2E_FIREFOX=1 pnpm test:e2e --project=firefox
    ...(process.env.E2E_FIREFOX
      ? [
          {
            name: 'firefox',
            use: {
              ...devices['Desktop Firefox'],
              viewport: { width: 1440, height: 900 },
              // Our COOP header moves the page to a new browsing context, where Playwright's
              // Firefox loses the emulated colour scheme. Test browser only; the header still ships.
              launchOptions: {
                firefoxUserPrefs: { 'browser.tabs.remote.useCrossOriginOpenerPolicy': false },
              },
            },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: 'node apps/server/src/main.ts',
      url: `${API}/api/health`,
      reuseExistingServer: reuseServers,
      timeout: 30_000,
      env: {
        NODE_ENV: 'test',
        PORT: API_PORT,
        LOG_LEVEL: 'warn',
        MODERATION_PROVIDER: 'fake',
        SUITABILITY_PROVIDER: 'fake',
        MAILER: 'console',
        HUMAN_VERIFIER: 'fake',
        CONTACT_PHONE: '+48000000000',
        DATABASE_PATH: dbPath,
        RESUME_DIR: resumeDir,
        CORS_ALLOWED_ORIGINS: SITE,
        // Specs send a distinct X-Real-IP per request (e2e/fixtures.ts) so per-client limits never
        // couple tests together; the global caps still apply.
        CLIENT_IP_SOURCE: 'x-real-ip',
      },
    },
    {
      command: `pnpm --filter @portfolio/web exec astro build && pnpm --filter @portfolio/web exec ${edgeServer}`,
      url: SITE,
      reuseExistingServer: reuseServers,
      timeout: 240_000,
      env: {
        PUBLIC_API_BASE_URL: API,
        PUBLIC_SITE_URL: SITE,
        // An empty sitekey keeps the phone reveal on the fake verifier whatever the local .env says.
        PUBLIC_TURNSTILE_SITE_KEY: '',
        // Test IDs build the analytics chunks and CSP origins in; the fixtures stub every request.
        PUBLIC_GA4_ID: 'G-E2ETEST000',
        PUBLIC_POSTHOG_KEY: 'phc_e2e_test_key',
        PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
      },
    },
  ],
});
