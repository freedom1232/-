import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
});
const errors = [];

async function open(extra = {}) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    ...extra,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  return { context, page };
}

// Loader state
{
  const { context, page } = await open();
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(outDir, 'hero-loader.png') });
  await context.close();
}

// Rest state after the loader and a moment of settling
{
  const { context, page } = await open();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(outDir, 'hero-envelope-rest.png') });
  await page.locator('.hero-cta').hover();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: path.join(outDir, 'hero-hover.png') });
  await context.close();
}

// Reduced motion: static petal frame
{
  const { context, page } = await open({ reducedMotion: 'reduce' });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, 'hero-reduced.png') });
  await context.close();
}

console.log(errors.length ? errors.join('\n') : 'No page errors captured');
await browser.close();
