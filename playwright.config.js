import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 180_000,
  outputDir: process.env.MURAL_BROWSER_OUTPUT || 'test-results',
  reporter: [['list'], ['json', { outputFile: process.env.MURAL_BROWSER_REPORT || 'test-results/report.json' }]],
  use: {
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    video: 'on',
    trace: 'on',
    screenshot: 'on',
    launchOptions: { args: [
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      '--renderer-process-limit=1',
    ] },
  },
});
