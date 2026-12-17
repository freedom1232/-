import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const pageUrl = pathToFileURL(path.join(root, 'concepts', 'hero-sky-02', 'index.html')).href;
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
});
const errors = [];

async function capture(name, width, height, lang) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    locale: lang === 'zh' ? 'zh-CN' : 'en-US',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`${name}: ${error.message}`));
  await page.goto(`${pageUrl}?lang=${lang}`, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((image) =>
        image.complete ? Promise.resolve() : new Promise((resolve) => image.addEventListener('load', resolve)),
      ),
    );
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(root, 'shots', name) });
  const info = await page.evaluate(() => ({
    title: document.title,
    petals: document.querySelectorAll('#petals g g').length,
    fonts:
      document.fonts.check('600 16px "Noto Serif SC"', '每个结论') &&
      document.fonts.check('16px "Instrument Serif"'),
  }));
  console.log(name, JSON.stringify(info));
  await context.close();
}

await capture('hero-sky-concept-desktop-zh.png', 1440, 900, 'zh');
await capture('hero-sky-concept-desktop-en.png', 1440, 900, 'en');
await capture('hero-sky-concept-mobile-zh.png', 390, 844, 'zh');
console.log(errors.length ? errors.join('\n') : 'No page errors captured');
await browser.close();
