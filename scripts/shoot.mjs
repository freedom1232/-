import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');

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

const logs = [];

async function openPage(viewport, route = '/', language = 'zh') {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale: language === 'zh' ? 'zh-CN' : 'en-US',
  });
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') logs.push(`[console.error] ${message.text()}`);
  });
  page.on('pageerror', (error) => logs.push(`[pageerror] ${error.message}`));
  page.on('requestfailed', (request) =>
    logs.push(`[requestfailed] ${request.url()} ${request.failure()?.errorText}`),
  );
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(route === '/' ? 4200 : 900);
  return { context, page };
}

const desktop = await openPage({ width: 1440, height: 900 }, '/');
await desktop.page.screenshot({ path: path.join(outDir, 'hero-desktop-zh.png') });
await desktop.page.getByRole('button', { name: 'EN', exact: true }).first().click();
await desktop.page.waitForTimeout(300);
await desktop.page.screenshot({ path: path.join(outDir, 'hero-desktop-en.png') });
await desktop.context.close();

const workbench = await openPage({ width: 1440, height: 900 }, '/workbench');
await workbench.page.screenshot({ path: path.join(outDir, 'workbench-desktop.png') });
await workbench.page.screenshot({ path: path.join(outDir, 'workbench-full.png'), fullPage: true });
await workbench.context.close();

const report = await openPage({ width: 1440, height: 900 }, '/report');
await report.page.screenshot({ path: path.join(outDir, 'report-desktop.png') });
await report.page.screenshot({ path: path.join(outDir, 'report-full.png'), fullPage: true });
await report.context.close();

const guide = await openPage({ width: 1440, height: 900 }, '/guide');
await guide.page.screenshot({ path: path.join(outDir, 'guide-desktop.png') });
await guide.page.screenshot({ path: path.join(outDir, 'guide-full.png'), fullPage: true });
await guide.context.close();

const mobile = await openPage({ width: 390, height: 844 }, '/');
await mobile.page.screenshot({ path: path.join(outDir, 'hero-mobile.png') });
await mobile.page.screenshot({ path: path.join(outDir, 'hero-mobile-full.png'), fullPage: true });
await mobile.context.close();

const mobileWorkbench = await openPage({ width: 390, height: 844 }, '/workbench');
await mobileWorkbench.page.screenshot({ path: path.join(outDir, 'workbench-mobile.png') });
await mobileWorkbench.page.screenshot({
  path: path.join(outDir, 'workbench-mobile-full.png'),
  fullPage: true,
});
await mobileWorkbench.context.close();

const mobileReport = await openPage({ width: 390, height: 844 }, '/report');
await mobileReport.page.screenshot({ path: path.join(outDir, 'report-mobile.png') });
await mobileReport.page.screenshot({
  path: path.join(outDir, 'report-mobile-full.png'),
  fullPage: true,
});
await mobileReport.context.close();

console.log(logs.length ? logs.slice(0, 30).join('\n') : 'No page errors captured');
await browser.close();
