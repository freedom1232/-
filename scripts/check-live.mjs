import { chromium } from '@playwright/test';

const siteUrl =
  process.env.COROLLARY_LIVE_URL ?? 'https://corollary.mingxi-corollary.workers.dev';
const liveHost = new URL(siteUrl).hostname;
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ locale: 'zh-CN' });
const page = await context.newPage();
const errors = [];
const external = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('request', (request) => {
  const url = new URL(request.url());
  if (url.hostname !== liveHost && url.protocol !== 'data:') {
    external.push(request.url());
  }
});

await page.goto(`${siteUrl}/`, {
  waitUntil: 'load',
  timeout: 120000,
});
await page.waitForFunction(() => document.querySelector('.northline canvas')?.dataset.status === 'ready', null, {
  timeout: 30000,
});
const hero = await page.evaluate(() => ({
  title: document.title,
  heading: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim(),
  canvas: Boolean(document.querySelector('.northline canvas')),
  scene: document.querySelector('.northline canvas')?.dataset.scene,
  primaryLabel: document.querySelector('.hero-primary')?.textContent?.replace(/\s+/g, ' ').trim(),
  route: location.hash,
}));

await page.goto(`${siteUrl}/#/workbench`, {
  waitUntil: 'load',
  timeout: 120000,
});
await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, {
  timeout: 30000,
});
const workbench = await page.evaluate(() => ({
  source: document.querySelector('.wb')?.getAttribute('data-dataset-source'),
  insights: document.querySelectorAll('.insight').length,
  title: document.querySelector('.wb-dataset-title')?.textContent?.trim(),
}));

await page.goto(`${siteUrl}/#/report`, {
  waitUntil: 'load',
  timeout: 120000,
});
await page.waitForFunction(() => Boolean(document.querySelector('.report-page')), null, {
  timeout: 30000,
});
const report = await page.evaluate(() => ({
  title: document.querySelector('.paper-title')?.textContent?.trim(),
  standfirst: document.querySelector('.paper-standfirst')?.textContent?.trim(),
}));

await page.goto(`${siteUrl}/#/guide`, {
  waitUntil: 'load',
  timeout: 120000,
});
await page.waitForFunction(() => Boolean(document.querySelector('.guide-main')), null, {
  timeout: 30000,
});
const guide = await page.evaluate(() => {
  const links = Array.from(document.querySelectorAll('a')).map((anchor) => anchor.getAttribute('href') ?? '');
  return {
    heading: document.querySelector('.guide-intro h1')?.textContent?.trim(),
    imageCount: document.querySelectorAll('.guide-shot img').length,
    personalLinks: links.filter(
      (href) => /^(mailto:|tel:)/i.test(href) || href.includes('github.com') || href === '#/about',
    ),
    hasAboutEntry: Boolean(document.querySelector('a[href="#/about"]')),
  };
});

await page.goto(`${siteUrl}/#/case-study`, {
  waitUntil: 'load',
  timeout: 120000,
});
await page.waitForFunction(() => Boolean(document.querySelector('.case-study-page')), null, {
  timeout: 30000,
});
const caseStudy = await page.evaluate(() => ({
  heading: document.querySelector('.case-intro h1')?.textContent?.trim(),
  sections: document.querySelectorAll('.case-section').length,
  faqs: document.querySelectorAll('.case-faq details').length,
}));

console.log(JSON.stringify({ hero, workbench, report, guide, caseStudy, errors, external }, null, 2));
await browser.close();
if (
  errors.length ||
  external.length ||
  !hero.canvas ||
  hero.scene !== 'vortex' ||
  !hero.primaryLabel?.includes('用示例数据开始分析') ||
  !guide.heading?.includes('7 步') ||
  guide.imageCount < 6 ||
  guide.personalLinks.length ||
  guide.hasAboutEntry ||
  !caseStudy.heading?.includes('有证据的结论') ||
  caseStudy.sections < 10 ||
  caseStudy.faqs !== 6
) {
  process.exitCode = 1;
}
