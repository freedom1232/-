import { chromium } from '@playwright/test';
import path from 'node:path';

const URL = process.env.HOME_URL || 'http://127.0.0.1:4173/index.html';
const outDir = process.env.HOME_OUT || 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/shots';

const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});

const logs = [];
async function open(viewport, lang = 'zh') {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: lang === 'zh' ? 'zh-CN' : 'en-US' });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.sv-home')?.dataset.ready === '1', null, { timeout: 25000 }).catch(() => logs.push('sv-home never became ready'));
  await page.waitForTimeout(2600);
  return { context, page };
}
const scrollTo = async (page, y, wait = 900) => {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForTimeout(wait);
};
const topOf = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return 0;
  return el.getBoundingClientRect().top + window.scrollY;
}, sel);

const d = await open({ width: 1440, height: 900 }, 'zh');
await d.page.screenshot({ path: path.join(outDir, 'home-01-hero-zh.png') });
const proTop = await topOf(d.page, '.prologue');
await scrollTo(d.page, proTop + 120, 1400);
await d.page.screenshot({ path: path.join(outDir, 'home-02-prologue.png') });
const findTop = await topOf(d.page, '.sv-finding');
await scrollTo(d.page, findTop + 40, 1200);
await d.page.screenshot({ path: path.join(outDir, 'home-03-finding.png') });
const whyTop = await topOf(d.page, '.why');
const whyRange = await d.page.evaluate(() => { const el = document.querySelector('.why'); return el ? el.offsetHeight - window.innerHeight : 0; });
for (const [i, label] of [[0, 'why-01'], [2, 'why-03'], [5, 'why-06']]) {
  await scrollTo(d.page, whyTop + ((i + 0.55) / 6) * whyRange, 1100);
  await d.page.screenshot({ path: path.join(outDir, `home-04-${label}.png`) });
}
const ctaTop = await topOf(d.page, '.sv-cta');
await scrollTo(d.page, ctaTop - 40, 900);
await d.page.screenshot({ path: path.join(outDir, 'home-05-cta.png') });
// English hero
await scrollTo(d.page, 0, 700);
await d.page.getByRole('button', { name: 'EN', exact: true }).first().click();
await d.page.waitForFunction(() => document.querySelector('.sv-home')?.dataset.ready === '1', null, { timeout: 25000 }).catch(() => {});
await d.page.waitForTimeout(2600);
await d.page.screenshot({ path: path.join(outDir, 'home-01-hero-en.png') });
await d.context.close();

const m = await open({ width: 390, height: 844 }, 'zh');
await m.page.screenshot({ path: path.join(outDir, 'home-m1-hero.png') });
const mFind = await topOf(m.page, '.sv-finding');
await scrollTo(m.page, mFind + 20, 1100);
await m.page.screenshot({ path: path.join(outDir, 'home-m2-finding.png') });
const mWhy = await topOf(m.page, '.why');
await scrollTo(m.page, mWhy + 120, 1100);
await m.page.screenshot({ path: path.join(outDir, 'home-m3-why.png') });
await m.context.close();

await browser.close();
console.log(logs.length ? logs.slice(0, 12).join('\n') : 'no console errors');
