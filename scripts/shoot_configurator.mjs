import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
fs.mkdirSync(outDir, { recursive: true });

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

async function openPage(viewport, language = 'zh') {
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
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(1800);
  return { context, page };
}

async function shot(page, name, fullPage = false) {
  await page.screenshot({ path: path.join(outDir, name), fullPage });
}

const desktop = await openPage({ width: 1440, height: 900 });
await shot(desktop.page, 'configure-desktop-window.png');

await desktop.page.locator('.cf-step-tab').nth(1).click();
await desktop.page.waitForTimeout(700);
for (const skill of ['归因', '异常']) {
  await desktop.page.locator('.cf-option--skill', { hasText: skill }).click();
}
await desktop.page.waitForTimeout(500);
await shot(desktop.page, 'configure-desktop-skills.png');

await desktop.page.locator('.cf-step-tab').nth(2).click();
await desktop.page.waitForTimeout(700);
await desktop.page.locator('.cf-option', { hasText: '只看关键数字' }).click();
await desktop.page.waitForTimeout(500);
await shot(desktop.page, 'configure-desktop-evidence.png');

await desktop.page.locator('.cf-step-tab').nth(3).click();
await desktop.page.waitForTimeout(900);
await desktop.page.locator('.cf-option', { hasText: '决策备忘' }).click();
await desktop.page.waitForTimeout(500);
await shot(desktop.page, 'configure-desktop-finish.png');

await desktop.page.getByRole('button', { name: '进入工作台', exact: true }).click();
await desktop.page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
await desktop.page.waitForTimeout(500);
await shot(desktop.page, 'configure-desktop-workbench.png');
await desktop.page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
await desktop.page.waitForTimeout(500);
await shot(desktop.page, 'configure-desktop-report.png');
await desktop.context.close();

const english = await openPage({ width: 1440, height: 900 }, 'en');
await shot(english.page, 'configure-desktop-en.png');
await english.context.close();

const tablet = await openPage({ width: 768, height: 1024 });
await shot(tablet.page, 'configure-tablet-window.png', true);
await tablet.context.close();

const mobile = await openPage({ width: 390, height: 844 });
await shot(mobile.page, 'configure-mobile-window.png');
await shot(mobile.page, 'configure-mobile-window-full.png', true);
await mobile.page.locator('.cf-step-tab').nth(3).click();
await mobile.page.waitForTimeout(900);
await mobile.page.locator('.cf-option', { hasText: '决策备忘' }).click();
await mobile.page.waitForTimeout(500);
await mobile.page.locator('.cf-stage').scrollIntoViewIfNeeded();
await mobile.page.waitForTimeout(200);
await shot(mobile.page, 'configure-mobile-finish.png');
await shot(mobile.page, 'configure-mobile-finish-full.png', true);
await mobile.context.close();

const reduced = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
  reducedMotion: 'reduce',
});
const reducedPage = await reduced.newPage();
reducedPage.on('pageerror', (error) => logs.push(`[pageerror] ${error.message}`));
await reducedPage.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
await reducedPage.waitForTimeout(900);
await reducedPage.screenshot({ path: path.join(outDir, 'configure-reduced.png') });
await reduced.close();

console.log(logs.length ? logs.join('\n') : 'NO PAGE ERRORS');
await browser.close();
