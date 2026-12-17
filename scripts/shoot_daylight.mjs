import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];

async function open(route) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(route === '/' ? 4200 : 900);
  return { context, page };
}

{
  const { context, page } = await open('/guide');
  await page.evaluate(() => window.scrollTo(0, 880));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'guide-scroll.png') });
  await context.close();
}

{
  const { context, page } = await open('/workbench');
  await page.evaluate(() => window.scrollTo(0, 1380));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'workbench-scroll.png') });
  await context.close();
}

{
  const { context, page } = await open('/');
  await page.evaluate(() => window.scrollTo(0, 760));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'hero-to-descent.png') });
  await context.close();
}

console.log(errors.length ? errors.join('\n') : 'No page errors captured');
await browser.close();
