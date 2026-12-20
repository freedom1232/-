import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots', 'redesign');
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];

async function shoot(name, route, { fullPage = false, setup, settleMs = 300 } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`[${name}] pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[${name}] console: ${message.text()}`);
  });
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  if (setup) await setup(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(settleMs);
  if (fullPage) {
    // A full-page capture shows the whole document; reveal every focus block so
    // below-fold content is not left pending.
    await page.evaluate(() => {
      document.querySelectorAll('.reveal').forEach((el) => {
        el.classList.remove('is-pending');
        el.classList.add('is-in');
      });
    });
    await page.waitForTimeout(250);
  }
  const metrics = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    height: document.documentElement.scrollHeight,
  }));
  await page.screenshot({ path: path.join(outDir, name), fullPage });
  await context.close();
  console.log('wrote', path.join(outDir, name), JSON.stringify(metrics));
}

// 1. Home — the claim, the reading block, the three entries and the flow.
await shoot('01-home.png', '/', {
  fullPage: true,
  settleMs: 600,
  setup: async (page) => {
    await page.waitForFunction(
      () =>
        document.querySelector('.home-claim')?.getAttribute('data-bit-state') === 'done' &&
        document.querySelectorAll('[data-countup-done="true"]').length >= 1,
      null,
      { timeout: 8000 },
    );
  },
});

// 2. Workbench — the canonical "start with sample" flow (zero selected, audit hint on first insight).
await shoot('02-workbench.png', '/', {
  setup: async (page) => {
    await page.locator('.entry--primary').click();
    await page.waitForFunction(
      () => location.hash === '#/workbench' && Boolean(document.querySelector('.wb-main')),
      null,
      { timeout: 6000 },
    );
    await page.waitForTimeout(600);
    await page.waitForFunction(
      () => document.querySelectorAll('.kpi-value [data-countup-done="true"]').length === 4,
      null,
      { timeout: 6000 },
    );
  },
});

// 3. Report — the prefilled sample report with its evidence spine and receipts.
await shoot('03-report.png', '/report', {
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
    await page.waitForTimeout(300);
  },
});

// 4. Configure — the four-step setup sheet with its live preview.
await shoot('04-configure.png', '/configure', {
  fullPage: true,
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.cf')), null, { timeout: 6000 });
    await page.waitForTimeout(500);
  },
});

// 4b. Configure with the CSV import dialog open — overlay legibility check.
await shoot('04b-configure-import.png', '/configure', {
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.cf')), null, { timeout: 6000 });
    await page.locator('.cf-source-button').click();
    await page.waitForSelector('.di-panel', { timeout: 6000 });
    await page.waitForTimeout(450);
  },
});

// 5. Guide — the illustrated seven-step guide.
await shoot('05-guide.png', '/guide', {
  fullPage: true,
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.guide-main')), null, { timeout: 6000 });
  },
});

// 6. Case study — the worked product example.
await shoot('06-case-study.png', '/case-study', {
  fullPage: true,
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.case-section')), null, { timeout: 6000 });
  },
});

// 7. Loading overlay between Configure and Workbench — one mid-run frame.
await shoot('07-loading.png', '/configure', {
  settleMs: 0,
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.cf')), null, { timeout: 6000 });
    await page.locator('.cf-step-tab').nth(3).click();
    await page.waitForTimeout(400);
    await page.locator('.cf-next').click();
    await page.waitForSelector('.cf-loading', { timeout: 4000 });
    await page.waitForFunction(
      () => document.querySelector('.cf-loading-steps .is-current')?.textContent?.includes('回答问题'),
      null,
      { timeout: 4000 },
    );
  },
});

// 8. Assistant drawer — a rule-mode answer with its receipt list open.
await shoot('08-agent-drawer.png', '/workbench', {
  setup: async (page) => {
    await page.waitForSelector('.wb-main', { timeout: 6000 });
    await page.waitForTimeout(500);
    await page.locator('[data-agent-open]').click();
    await page.waitForSelector('.agent-drawer', { timeout: 6000 });
    await page.waitForTimeout(350);
    await page.locator('[data-agent-input]').fill('哪一周最异常？');
    await page.locator('[data-agent-send]').click();
    await page.waitForSelector('[data-agent-message][data-agent-role="assistant"]', { timeout: 6000 });
    await page.locator('.agent-receipts summary').last().click();
    await page.waitForTimeout(300);
  },
  settleMs: 200,
});

// 9. Assistant settings — provider presets, editable endpoint and the local-only key notice.
await shoot('09-agent-settings.png', '/workbench', {
  setup: async (page) => {
    await page.waitForSelector('.wb-main', { timeout: 6000 });
    await page.locator('[data-agent-open]').click();
    await page.waitForSelector('.agent-drawer', { timeout: 6000 });
    await page.locator('[data-agent-settings-toggle]').click();
    await page.waitForSelector('[data-agent-settings]', { timeout: 6000 });
    await page.locator('[data-agent-api-key]').fill('sk-demo-not-a-real-key');
    await page.waitForTimeout(250);
  },
  settleMs: 200,
});

// 10. Home — React Bits surfaces: BlurText settled, spotlight + magnet on the primary entry.
await shoot('10-home-bits.png', '/', {
  settleMs: 400,
  setup: async (page) => {
    await page.waitForFunction(
      () => document.querySelector('.home-claim')?.getAttribute('data-bit-state') === 'done',
      null,
      { timeout: 8000 },
    );
    await page.locator('.entry--primary').hover({ position: { x: 168, y: 36 } });
    await page.waitForTimeout(700);
  },
});

await browser.close();
console.log('console errors', errors.length ? errors : 'none');
console.log('done');
if (errors.length) process.exitCode = 1;
