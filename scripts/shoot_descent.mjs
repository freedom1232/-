import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];

async function open(viewport, options = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    ...options,
  });
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[console.error] ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`));
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(2400);
  return { context, page };
}

async function scrollToChapter(page, index) {
  await page.evaluate((chapterIndex) => {
    const section = document.querySelector('.dd');
    if (!(section instanceof HTMLElement)) return;
    const range = section.offsetHeight - window.innerHeight;
    const top = window.scrollY + section.getBoundingClientRect().top;
    window.scrollTo({
      top: top + (chapterIndex / 6) * range,
      behavior: 'instant',
    });
  }, index);
}

async function readChapter(page) {
  return page.evaluate(() => {
    const section = document.querySelector('.dd');
    const title = document.querySelector('.dd-title');
    const eyebrow = document.querySelector('.dd-eyebrow');
    const inView = section ? section.getBoundingClientRect().top < window.innerHeight : false;
    return {
      title: title?.textContent?.trim(),
      eyebrow: eyebrow?.textContent?.trim(),
      top: section ? Math.round(section.getBoundingClientRect().top) : null,
      sectionHeight: section ? section.offsetHeight : null,
      inView,
    };
  });
}

{
  const { context, page } = await open({ width: 1440, height: 900 });
  const chapters = [
    ['cover', 0],
    ['rows', 1],
    ['window', 2],
    ['driver', 3],
    ['exception', 4],
    ['receipt', 5],
  ];
  for (const [name, index] of chapters) {
    await scrollToChapter(page, index);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `descent-${name}-desktop.png`) });
    console.log(name, await readChapter(page));
  }
  await context.close();
}

{
  const { context, page } = await open({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  await scrollToChapter(page, 3);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, 'descent-reduced.png') });
  await context.close();
}

{
  const { context, page } = await open({ width: 390, height: 844 });
  for (const [name, index] of [
    ['cover', 0],
    ['window', 2],
    ['receipt', 5],
  ]) {
    await scrollToChapter(page, index);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `descent-${name}-mobile.png`) });
    console.log(`mobile ${name}`, await readChapter(page));
  }
  await context.close();
}

{
  const { context, page } = await open({ width: 1440, height: 900 });
  await page.getByRole('button', { name: 'EN', exact: true }).first().click();
  await page.waitForTimeout(250);
  for (const [name, index] of [
    ['cover', 0],
    ['driver', 3],
    ['receipt', 5],
  ]) {
    await scrollToChapter(page, index);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `descent-${name}-en.png`) });
  }
  await context.close();
}

{
  const { context, page } = await open({ width: 1024, height: 768 });
  await scrollToChapter(page, 2);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, 'descent-window-1024.png') });
  await context.close();
}

{
  const { context, page } = await open({ width: 768, height: 1024 });
  await scrollToChapter(page, 2);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(outDir, 'descent-window-768.png') });
  await context.close();
}

console.log(errors.length ? errors.join('\n') : 'No page errors captured');
await browser.close();
