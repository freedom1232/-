import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
const sampleBuffer = fs.readFileSync(path.join(root, 'data', 'content-growth-weekly.csv'));
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const errors = [];

async function open(viewport) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  return { context, page };
}

const desktop = await open({ width: 1440, height: 900 });
await desktop.page.screenshot({ path: path.join(outDir, 'upload-window.png') });
await desktop.page.locator('.cf-source-button').click();
await desktop.page.waitForSelector('.di-panel');
await desktop.page.waitForTimeout(350);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-dialog-empty.png') });
await desktop.page.locator('.di-panel input[type="file"]').setInputFiles({
  name: 'content-growth-weekly.csv',
  mimeType: 'text/csv',
  buffer: sampleBuffer,
});
await desktop.page.waitForSelector('.di-ready');
await desktop.page.waitForTimeout(350);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-dialog-mapped.png') });
await desktop.page.locator('.di-body').evaluate((node) => {
  node.scrollTop = node.scrollHeight;
});
await desktop.page.waitForTimeout(250);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-dialog-ready.png') });
await desktop.page.getByRole('button', { name: '使用这张表', exact: true }).click();
await desktop.page.waitForSelector('.di-panel', { state: 'detached' });
await desktop.page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'upload');
await desktop.page.waitForTimeout(400);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-config.png') });
await desktop.page.locator('.cf-step-tab').nth(3).click();
await desktop.page.waitForTimeout(400);
await desktop.page.getByRole('button', { name: '进入工作台', exact: true }).click();
await desktop.page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
await desktop.page.waitForTimeout(450);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-workbench.png') });
await desktop.page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
await desktop.page.waitForTimeout(450);
await desktop.page.screenshot({ path: path.join(outDir, 'upload-report.png') });
await desktop.context.close();

const mobile = await open({ width: 390, height: 844 });
await mobile.page.locator('.cf-source-button').scrollIntoViewIfNeeded();
await mobile.page.locator('.cf-source-button').click();
await mobile.page.waitForSelector('.di-panel');
await mobile.page.waitForTimeout(350);
await mobile.page.screenshot({ path: path.join(outDir, 'upload-dialog-mobile-empty.png') });
await mobile.page.locator('.di-panel input[type="file"]').setInputFiles({
  name: 'content-growth-weekly.csv',
  mimeType: 'text/csv',
  buffer: sampleBuffer,
});
await mobile.page.waitForSelector('.di-ready');
await mobile.page.waitForTimeout(350);
await mobile.page.screenshot({ path: path.join(outDir, 'upload-dialog-mobile-mapped.png') });
const mobileState = await mobile.page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  panelWidth: Math.round(document.querySelector('.di-panel')?.getBoundingClientRect().width ?? 0),
  panelScrollWidth: document.querySelector('.di-panel')?.scrollWidth,
}));
console.log('mobile dialog', mobileState);
await mobile.context.close();

console.log(errors.length ? errors.join('\n') : 'NO PAGE ERRORS');
await browser.close();
