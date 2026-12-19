import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots', 'redesign');
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });

async function shoot(name, route, { fullPage = false, setup } = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  if (setup) await setup(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  if (fullPage) {
    // A full-page capture shows the whole document; reveal every flex-focus
    // block so below-fold content is not left blurred/hidden.
    await page.evaluate(() => {
      document.querySelectorAll('.reveal').forEach((el) => {
        el.classList.remove('is-pending');
        el.classList.add('is-in');
      });
    });
    await page.waitForTimeout(250);
  }
  await page.screenshot({ path: path.join(outDir, name), fullPage });
  await context.close();
  console.log('wrote', path.join(outDir, name));
}

// 1. Home — the full instrument-bench console (claim, reading block, three entries, flow).
await shoot('01-home.png', '/', { fullPage: true });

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
  },
});

// 3. Report — the prefilled sample report with its evidence spine and receipts.
await shoot('03-report.png', '/report', {
  setup: async (page) => {
    await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
    await page.waitForTimeout(300);
  },
});

await browser.close();
console.log('done');
