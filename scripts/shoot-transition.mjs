import { chromium } from '@playwright/test';
import path from 'node:path';

const URL = process.env.HOME_URL || 'http://127.0.0.1:4173/index.html';
const outDir = process.env.HOME_OUT || 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/shots';
const prefix = process.env.SHOT_PREFIX || 'tr';

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});

const logs = [];
async function open(viewport, locale = 'zh-CN') {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('console', (m) => { if (m.type() === 'error') logs.push(`[error] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.sv-home')?.dataset.ready === '1', null, { timeout: 25000 }).catch(() => logs.push('not ready'));
  await page.waitForTimeout(2800);
  return { context, page };
}
const scrollTo = async (page, y, wait = 2300) => {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForTimeout(wait);
};

const d = await open({ width: 1440, height: 900 });
const vh = 900;
const areaH = await d.page.evaluate(() => document.querySelector('.hero-scroll-area').offsetHeight);
const travel = areaH - vh; // 2700
const stops = [
  ['00-top', 0],
  ['01-stage2', Math.round(travel * 0.3)],
  ['02-stage3', Math.round(travel * 0.56)],
  ['03-shrink-begin', Math.round(travel * 0.66)],
  ['04-wipe-mid', Math.round(travel * 0.82)],
  ['05-shrink-deep', Math.round(travel * 0.93)],
  ['06-intro-over', Math.round(travel * 1.1)],
  ['07-intro-handover', Math.round(travel * 1.24)],
];
for (const [name, y] of stops) {
  await scrollTo(d.page, y);
  await d.page.screenshot({ path: path.join(outDir, `${prefix}-d-${name}.png`) });
}
await d.context.close();

const m = await open({ width: 390, height: 844 });
const mArea = await m.page.evaluate(() => document.querySelector('.hero-scroll-area').offsetHeight);
const mTravel = mArea - 844; // 100vh
const mStops = [
  ['00-top', 0],
  ['01-stage2', Math.round(mTravel * 0.32)],
  ['02-stage3', Math.round(mTravel * 0.58)],
  ['03-wipe-mid', Math.round(mTravel * 0.82)],
  ['04-intro-over', Math.round(mTravel * 1.12)],
];
for (const [name, y] of mStops) {
  await scrollTo(m.page, y);
  await m.page.screenshot({ path: path.join(outDir, `${prefix}-m-${name}.png`) });
}
await m.context.close();

await browser.close();
console.log(logs.length ? logs.slice(0, 10).join('\n') : 'no console errors');
