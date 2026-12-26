import { defineConfig } from '@playwright/test';
// Usa o Edge que já vem com o Windows, para não descarregar outro navegador.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3, // mais navegadores a arrancar ao mesmo tempo passam o limite de tempo
  timeout: 15000,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4329', channel: process.env.CI ? undefined : 'msedge', serviceWorkers: 'block', locale: 'pt-PT', timezoneId: 'Europe/Lisbon' },
  projects: [
    { name: 'portatil', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'telemovel', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
  webServer: [
    { command: 'npm run build && npx astro preview --port 4329', url: 'http://localhost:4329', reuseExistingServer: false, timeout: 120000, env: { PUBLIC_CAUDAL_SERVIDOR: 'http://localhost:4330' } },
    { command: 'node tests/servidor/local.mjs', port: 4330, reuseExistingServer: false },
  ],
});
