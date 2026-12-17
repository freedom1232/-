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
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[console] ${message.text()}`);
  });
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(route === '/' ? 4200 : 900);
  return { context, page };
}

async function nightValue(page) {
  return page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
  );
}

{
  const { context, page } = await open('/');
  await page.screenshot({ path: path.join(outDir, 'hero-daylight.png') });
  const heroState = await page.evaluate(() => ({
    ctaTag: document.querySelector('.hero-cta')?.tagName,
    ctaHref: document.querySelector('.hero-cta')?.getAttribute('href'),
    workbenchLinks: Array.from(document.querySelectorAll('.hero a[href="#/workbench"]')).length,
  }));
  console.log('hero state', heroState);
  await page.locator('.hero-cta').click();
  await page.waitForFunction(
    () => {
      const section = document.getElementById('descent');
      return section ? Math.abs(section.getBoundingClientRect().top) < 3 : false;
    },
    null,
    { timeout: 4000 },
  );
  console.log('after hero cta', await page.evaluate(() => ({
    hash: location.hash,
    scrollY: Math.round(window.scrollY),
    night: getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
    sun: `${getComputedStyle(document.documentElement).getPropertyValue('--sun-x').trim()},${getComputedStyle(document.documentElement).getPropertyValue('--sun-y').trim()}`,
  })));
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, max * 0.5);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, 'home-dusk.png') });
  console.log('home dusk', await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      night: style.getPropertyValue('--sky-night').trim(),
      dusk: style.getPropertyValue('--sky-dusk').trim(),
      sun: `${style.getPropertyValue('--sun-x').trim()},${style.getPropertyValue('--sun-y').trim()}`,
      moonOpacity: style.getPropertyValue('--moon-opacity').trim(),
      clouds: `${style.getPropertyValue('--sky-cloud-x').trim()},${style.getPropertyValue('--sky-cloud-y').trim()}`,
    };
  }));
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, 'home-night-end.png') });
  console.log('home end night', await nightValue(page));
  await context.close();
}

for (const route of ['/workbench', '/report', '/guide']) {
  const { context, page } = await open(route);
  const slug = route.slice(1);
  await page.screenshot({ path: path.join(outDir, `${slug}-day.png`) });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, `${slug}-night.png`) });
  console.log(slug, await page.evaluate(() => ({
    scrollY: Math.round(window.scrollY),
    max: document.documentElement.scrollHeight - window.innerHeight,
    night: getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
  })));
  await context.close();
}

console.log(errors.length ? errors.join('\n') : 'No page errors captured');
await browser.close();
