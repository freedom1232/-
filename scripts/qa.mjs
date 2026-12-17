import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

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

const failures = [];
const requests = [];
const external = [];
const consoleErrors = [];

async function newOfflinePage(viewport, locale = 'zh-CN') {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale,
    offline: true,
  });
  const page = await context.newPage();
  page.on('request', (request) => {
    const url = request.url();
    requests.push(url);
    if (/^https?:/i.test(url)) external.push(url);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  return { context, page };
}

// 1. The built file must load its hero with the network disabled.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(4200);
  const state = await page.evaluate(() => ({
    ready: Boolean(document.querySelector('.hero--ready')),
    loader: Boolean(document.querySelector('.loader')),
    canvas: Boolean(document.querySelector('canvas.hero-petals')),
    heading: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim(),
    font: document.fonts.check('16px "Noto Sans SC"'),
    latinFont: document.fonts.check('16px "Manrope"'),
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  console.log('offline hero', JSON.stringify(state));
  if (!state.ready || !state.canvas || !state.heading) failures.push('hero did not boot offline');
  if (!state.font || !state.latinFont) failures.push('embedded fonts did not load offline');
  await page.locator('.hero-cta').hover();
  await page.waitForTimeout(1400);
  await page.screenshot({ path: path.join(outDir, 'hero-hover.png') });
  await context.close();
}

// 1b. Reduced-motion: the petal ring must still render, without animation.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const reduced = await page.evaluate(() => ({
    ready: Boolean(document.querySelector('.hero--ready')),
    canvas: Boolean(document.querySelector('canvas.hero-petals')),
  }));
  if (!reduced.ready || !reduced.canvas) failures.push('reduced-motion hero did not render');
  await page.screenshot({ path: path.join(outDir, 'hero-reduced.png') });
  await context.close();
}

// 2. Adopt an insight, check the count updates, and verify the report flow.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/workbench`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const defaultLede = await page.locator('.wb-lede').innerText();
  if (!defaultLede.includes('阅读率在退潮——四周内下降 3.4 个百分点')) {
    failures.push('bundled sample did not keep the authored synthesis');
  }
  const before = await page.locator('.wb-report-count').innerText();
  await page.locator('.adopt-button').last().click();
  const after = await page.locator('.wb-report-count').innerText();
  console.log('adopt count', before, '->', after);
  if (before !== '5' || after !== '4') failures.push('adopt count did not update to 4');
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const count = await page.locator('.paper-finding').count();
  if (count !== 4) failures.push(`report should contain 4 findings, found ${count}`);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 .md' }).click();
  const download = await downloadPromise;
  const downloadPath = await download.path();
  if (downloadPath) {
    const content = fs.readFileSync(downloadPath, 'utf8');
    if (!content.includes('阅读率在退潮')) failures.push('exported markdown is missing the title');
  } else {
    failures.push('export did not produce a download');
  }
  await page.screenshot({ path: path.join(outDir, 'report-edited-state.png') });
  await context.close();
}

// 2b. The report framing follows the adopted set, not only the active request.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/workbench`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const initial = await page.evaluate(() => ({
    title: document.querySelector('.report-peek-title')?.textContent?.trim(),
    count: document.querySelector('.wb-report-count')?.textContent?.trim(),
  }));
  if (initial.title !== '阅读率在退潮，搜索在托底。') {
    failures.push('default report preview does not use the authored title');
  }
  await page.locator('.adopt-button').first().click();
  await page.waitForTimeout(300);
  const adopted = await page.evaluate(() => ({
    title: document.querySelector('.report-peek-title')?.textContent?.trim(),
    count: document.querySelector('.wb-report-count')?.textContent?.trim(),
  }));
  console.log('adopted framing', JSON.stringify({ initial, adopted }));
  if (adopted.count !== '4') failures.push('report preview count did not follow adoption');
  if (adopted.title === initial.title) failures.push('report preview title ignored the adopted subset');
  if (adopted.title !== '搜索是安静的反向支撑。') {
    failures.push('adopted-subset report title did not use the remaining structure finding');
  }
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(350);
  const report = await page.evaluate(() => ({
    title: document.querySelector('.paper-title')?.textContent?.trim(),
    findings: document.querySelectorAll('.paper-finding').length,
    findingTitles: Array.from(document.querySelectorAll('.paper-finding h2')).map((node) => node.textContent?.trim()),
    toolbar: document.querySelector('.report-toolbar-status')?.textContent?.replace(/\s+/g, ' ').trim(),
  }));
  console.log('adopted report framing', JSON.stringify(report));
  if (report.title !== adopted.title) failures.push('report title did not match the adopted-subset preview');
  if (report.findings !== 4) failures.push('adopted report should contain 4 findings');
  if (report.findingTitles.includes('曝光没退，阅读率先退。')) {
    failures.push('un-adopted trend finding still appears in the report');
  }
  if (!report.toolbar?.includes('4/5')) failures.push('report toolbar lost the active finding total after adoption');
  await page.locator('.report-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
  await page.locator('.adopt-button').first().click();
  await page.waitForTimeout(300);
  const restored = await page.evaluate(() => ({
    title: document.querySelector('.report-peek-title')?.textContent?.trim(),
    count: document.querySelector('.wb-report-count')?.textContent?.trim(),
  }));
  if (restored.title !== initial.title || restored.count !== '5') {
    failures.push('re-adopting the trend finding did not restore the authored report framing');
  }
  await context.close();
}

// 3. Report editing, the empty-report state and the illustrated guide.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/workbench`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const buttons = page.locator('.adopt-button[aria-pressed="true"]');
  for (let i = await buttons.count(); i > 0; i -= 1) {
    await buttons.nth(i - 1).click();
  }
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const emptyVisible = await page.locator('.report-empty').isVisible();
  if (!emptyVisible) failures.push('empty report state not shown after un-adopting everything');
  await page.goto(`${fileUrl}#/guide`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const guide = await page.evaluate(() => ({
    heading: document.querySelector('.guide-intro h1')?.textContent?.trim() ?? '',
    images: document.querySelectorAll('.guide-shot img').length,
    links: Array.from(document.querySelectorAll('a')).map((element) => element.getAttribute('href') ?? ''),
  }));
  console.log('guide heading', guide.heading, 'images', guide.images);
  if (!guide.heading.includes('7 步')) failures.push('illustrated guide did not open');
  if (guide.images < 6) failures.push('the guide is missing its example images');
  if (guide.links.some((href) => /^(mailto:|tel:)/i.test(href) || href.includes('github.com') || href === '#/about')) {
    failures.push('the guide contains a personal contact link or the removed About entry');
  }
  await page.goto(`${fileUrl}#/case-study`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const caseStudy = await page.evaluate(() => ({
    heading: document.querySelector('.case-intro h1')?.textContent?.trim() ?? '',
    sections: document.querySelectorAll('.case-section').length,
    faqs: document.querySelectorAll('.case-faq details').length,
  }));
  console.log('product case', JSON.stringify(caseStudy));
  if (!caseStudy.heading.includes('有证据的结论')) failures.push('the product case page did not open');
  if (caseStudy.sections < 10 || caseStudy.faqs !== 6) failures.push('the product case is missing its sections or FAQ');
  if (!guide.links.includes('#/case-study')) failures.push('the product case entry link is missing from the guide');
  await context.close();
}

// 4. Editing the report title changes its status.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: '编辑', exact: true }).click();
  const titleInput = page.locator('.paper-title-input');
  await titleInput.fill('A headline I rewrote');
  await titleInput.blur();
  const status = await page.locator('.report-toolbar-status').innerText();
  console.log('report edit status', status);
  if (!status.includes('已由你改写')) failures.push('report title edit did not update status');
  await context.close();
}

// 5. The Data Descent homepage chapter scrolls, jumps and hands off to the configurator.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(4200);
  const heroEntry = await page.evaluate(() => {
    const cta = document.querySelector('.hero-cta');
    const hero = document.querySelector('.hero');
    const heroSky = document.querySelector('.hero-sky');
    const style = getComputedStyle(document.documentElement);
    return {
      ctaTag: cta?.tagName ?? null,
      ctaHref: cta?.getAttribute('href') ?? null,
      workbenchLinks: document.querySelectorAll('.hero a[href="#/workbench"]').length,
      night: style.getPropertyValue('--sky-night').trim(),
      ambient: Number(style.getPropertyValue('--sky-ambient').trim()),
      sunX: parseFloat(style.getPropertyValue('--sun-x')),
      sunY: parseFloat(style.getPropertyValue('--sun-y')),
      moonX: parseFloat(style.getPropertyValue('--moon-x')),
      moonY: parseFloat(style.getPropertyValue('--moon-y')),
      moonOpacity: Number(style.getPropertyValue('--moon-opacity')),
      heroBackground: hero ? getComputedStyle(hero).backgroundColor : null,
      heroSkyVisibility: heroSky ? getComputedStyle(heroSky).visibility : null,
      sharedSun: Boolean(document.querySelector('.daylight .sky-sun')),
      sharedMoon: Boolean(document.querySelector('.daylight .sky-moon')),
    };
  });
  console.log('hero entry', JSON.stringify(heroEntry));
  if (heroEntry.ctaTag !== 'BUTTON' || heroEntry.ctaHref !== null) {
    failures.push('hero CTA still navigates directly instead of acting as a scroll cue');
  }
  if (heroEntry.workbenchLinks !== 0) {
    failures.push('hero still exposes a direct workbench link');
  }
  if (Number(heroEntry.night) !== 0) {
    failures.push('night atmosphere should start at daylight at the top of the homepage');
  }
  if (Math.abs(heroEntry.sunX - 86.373) > 0.5 || Math.abs(heroEntry.sunY - 28) > 0.5) {
    failures.push('the sun did not begin at the 2 o’clock position');
  }
  if (Math.abs(heroEntry.moonX - 13.627) > 0.5 || Math.abs(heroEntry.moonY - 72) > 0.5) {
    failures.push('the moon did not start at the 8 o’clock position');
  }
  if (heroEntry.moonOpacity > 0.01) {
    failures.push('the moon should not be visible at the start of the clock');
  }
  if (
    heroEntry.heroBackground !== 'rgba(0, 0, 0, 0)' &&
    heroEntry.heroBackground !== 'transparent'
  ) {
    failures.push('the Hero still paints an opaque background over the shared sky');
  }
  if (heroEntry.heroSkyVisibility !== 'hidden') {
    failures.push('the Hero’s duplicate sky image is still visible');
  }
  if (!heroEntry.sharedSun || !heroEntry.sharedMoon) {
    failures.push('the shared sky clock layers are missing');
  }
  if (Number(heroEntry.ambient) !== 0) {
    failures.push('the ambient petal field should stay hidden behind the Hero at the top');
  }

  await page.locator('.hero-cta').click();
  await page.waitForFunction(
    () => {
      const section = document.getElementById('what-it-does');
      return section ? Math.abs(section.getBoundingClientRect().top) < 3 : false;
    },
    null,
    { timeout: 4000 },
  );
  const heroCta = await page.evaluate(() => ({
    hash: location.hash,
    scrollY: Math.round(window.scrollY),
    night: Number(
      getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
    ),
    sunX: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sun-x')),
    sunY: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sun-y')),
    moonX: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--moon-x')),
    moonY: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--moon-y')),
    moonOpacity: Number(
      getComputedStyle(document.documentElement).getPropertyValue('--moon-opacity'),
    ),
  }));
  console.log('hero cta', JSON.stringify(heroCta));
  if (heroCta.hash !== '#/' || heroCta.scrollY < 800) {
    failures.push('hero CTA did not scroll to Data Descent');
  }
  if (heroCta.night < 0.1) {
    failures.push('the shared sky clock did not run while scrolling through the Hero');
  }
  if (heroCta.sunY <= 29) {
    failures.push('the sun did not begin descending during the Hero scroll');
  }

  const whatItDoes = await page.evaluate(() => ({
    heading: document.querySelector('#what-it-does h2')?.textContent?.trim(),
    panels: document.querySelectorAll('.what-panel').length,
  }));
  console.log('what it does', JSON.stringify(whatItDoes));
  if (whatItDoes.heading !== '这个网页能帮你做什么？') {
    failures.push('the capability card is missing after the Hero');
  }
  if (whatItDoes.panels !== 4) failures.push('the capability card should have four explanation panels');

  await page.locator('.what-next').click();
  await page.waitForFunction(
    () => {
      const section = document.getElementById('example-primer');
      return section ? Math.abs(section.getBoundingClientRect().top) < 3 : false;
    },
    null,
    { timeout: 6000 },
  );
  const primer = await page.evaluate(() => ({
    heading: document.querySelector('#example-primer h2')?.textContent?.trim(),
    questions: document.querySelectorAll('.primer-questions li').length,
    walkthrough: document.querySelectorAll('.primer-walkthrough > li').length,
  }));
  console.log('example primer', JSON.stringify(primer));
  if (primer.heading !== '先读：这个例子是什么') failures.push('the example primer did not open');
  if (primer.questions !== 3 || primer.walkthrough !== 5) {
    failures.push('the example primer does not contain the three questions and five walkthrough steps');
  }

  await page.locator('.primer-start').click();
  await page.waitForFunction(
    () => {
      const section = document.getElementById('descent');
      return section ? Math.abs(section.getBoundingClientRect().top) < 3 : false;
    },
    null,
    { timeout: 6000 },
  );

  await page.evaluate(() => {
    document.querySelector('.dd')?.scrollIntoView({ behavior: 'instant' });
  });
  await page.waitForTimeout(900);
  const cover = await page.evaluate(() => ({
    canvas: Boolean(document.querySelector('canvas.dd-canvas')),
    eyebrow: document.querySelector('.dd-eyebrow')?.textContent?.trim(),
    top: Math.round(document.querySelector('.dd')?.getBoundingClientRect().top ?? 0),
    railCount: document.querySelectorAll('.dd-rail-item').length,
  }));
  console.log('descent cover', JSON.stringify(cover));
  if (!cover.canvas) failures.push('data descent canvas is missing');
  if (cover.eyebrow !== '示例 · 6 屏看懂一次分析') failures.push('data descent cover is not active');
  if (cover.top !== 0) failures.push('data descent did not stick to the viewport');
  if (cover.railCount !== 6) failures.push('data descent should expose 6 chapter markers');

  // The Hero scroll gate above ran with default motion. The remaining rail
  // jumps are scroll-position checks; reduced motion gives them deterministic
  // instant landings instead of competing with Chromium's smooth-scroll tail.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(200);

  await page.locator('.dd-rail-item').nth(3).click();
  await page.waitForFunction(
    () => document.querySelector('.dd-eyebrow')?.textContent?.includes('归因'),
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => {
      const section = document.querySelector('.dd');
      if (!(section instanceof HTMLElement)) return false;
      const range = section.offsetHeight - window.innerHeight;
      const sectionTop = window.scrollY + section.getBoundingClientRect().top;
      return Math.abs(window.scrollY - (sectionTop + 0.5 * range)) < 2;
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(400);
  const driver = await page.evaluate(() => ({
    title: document.querySelector('.dd-title')?.textContent?.trim(),
    eyebrow: document.querySelector('.dd-eyebrow')?.textContent?.trim(),
    scrollY: Math.round(window.scrollY),
    night: Number(
      getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
    ),
    dusk: Number(
      getComputedStyle(document.documentElement).getPropertyValue('--sky-dusk').trim(),
    ),
    sunY: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sun-y')),
    moonOpacity: Number(
      getComputedStyle(document.documentElement).getPropertyValue('--moon-opacity'),
    ),
  }));
  console.log('descent driver', JSON.stringify(driver));
  if (!driver.title?.includes('看看是谁在减少') || !driver.eyebrow?.includes('归因')) {
    failures.push('data descent chapter jump did not land on the driver chapter');
  }
  if (driver.night < 0.3) {
    failures.push('night atmosphere did not progress into the descent');
  }
  if (driver.sunY < 50) {
    failures.push('the sun did not descend clockwise into the dusk');
  }
  if (driver.dusk < 0.7) {
    failures.push('dusk was not present in the middle of the descent');
  }
  if (driver.moonOpacity < 0.2) {
    failures.push('the moon did not begin rising during dusk');
  }
  await page.screenshot({ path: path.join(outDir, 'descent-qa-driver.png') });

  await page.evaluate(() => {
    const section = document.querySelector('.dd');
    if (!(section instanceof HTMLElement)) return;
    const range = section.offsetHeight - window.innerHeight;
    const sectionTop = window.scrollY + section.getBoundingClientRect().top;
    window.scrollTo({
      top: sectionTop + (1 / 6 + 0.02) * range,
      behavior: 'instant',
    });
  });
  await page.waitForTimeout(500);
  const reverse = await page.evaluate(
    () => document.querySelector('.dd-eyebrow')?.textContent?.trim(),
  );
  console.log('descent reverse', reverse);
  if (!reverse?.includes('原始数据')) {
    failures.push('reverse scroll did not return to the rows chapter');
  }

  await page.locator('.dd-rail-item').nth(5).click();
  await page.waitForFunction(
    () => document.querySelector('.dd-eyebrow')?.textContent?.includes('结论与依据'),
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => {
      const section = document.querySelector('.dd');
      if (!(section instanceof HTMLElement)) return false;
      const range = section.offsetHeight - window.innerHeight;
      const sectionTop = window.scrollY + section.getBoundingClientRect().top;
      return Math.abs(window.scrollY - (sectionTop + (5 / 6) * range)) < 2;
    },
    null,
    { timeout: 5000 },
  );
  await page.waitForTimeout(400);
  if (!(await page.locator('.dd-cta').isVisible())) {
    failures.push('data descent final CTA is missing');
  }

  await page.evaluate(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });
  await page.waitForTimeout(500);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const atBottom = await page.evaluate(
      () =>
        Math.abs(
          window.scrollY -
            (document.documentElement.scrollHeight - window.innerHeight),
        ) < 2,
    );
    if (atBottom) break;
    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: path.join(outDir, 'descent-qa-night-end.png') });
  await page.waitForFunction(
    () => {
      const value = Number(
        getComputedStyle(document.documentElement).getPropertyValue('--sky-night').trim(),
      );
      return Math.abs(value - 1) < 0.01;
    },
    null,
    { timeout: 3000 },
  );
  const nightEnd = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      scrollY: Math.round(window.scrollY),
      max: document.documentElement.scrollHeight - window.innerHeight,
      night: Number(style.getPropertyValue('--sky-night').trim()),
      dusk: Number(style.getPropertyValue('--sky-dusk').trim()),
      sunX: parseFloat(style.getPropertyValue('--sun-x')),
      sunY: parseFloat(style.getPropertyValue('--sun-y')),
      sunOpacity: Number(style.getPropertyValue('--sun-opacity')),
      moonX: parseFloat(style.getPropertyValue('--moon-x')),
      moonY: parseFloat(style.getPropertyValue('--moon-y')),
      moonOpacity: Number(style.getPropertyValue('--moon-opacity')),
      cloudX: parseFloat(style.getPropertyValue('--sky-cloud-x')),
      cloudY: parseFloat(style.getPropertyValue('--sky-cloud-y')),
    };
  });
  console.log('night end', JSON.stringify(nightEnd));
  if (nightEnd.night < 0.99) {
    failures.push('the night atmosphere did not reach its end state');
  }
  if (Math.abs(nightEnd.sunX - 71) > 0.5 || Math.abs(nightEnd.sunY - 88.105) > 0.5) {
    failures.push('the sun did not reach the 5 o’clock position');
  }
  if (nightEnd.sunOpacity > 0.01) {
    failures.push('the sun should have disappeared at the 5 o’clock position');
  }
  if (Math.abs(nightEnd.moonX - 8) > 0.5 || Math.abs(nightEnd.moonY - 50) > 0.5) {
    failures.push('the moon did not finish rising at the 9 o’clock position');
  }
  if (nightEnd.moonOpacity < 0.99) {
    failures.push('the moon should be visible at the end of the night');
  }
  if (nightEnd.dusk > 0.01) {
    failures.push('dusk should be over at full night');
  }
  if (nightEnd.cloudX > -4.5 || nightEnd.cloudY > -2.5) {
    failures.push('the middle clouds did not change position by the end of the descent');
  }

  await page.locator('.dd-cta').click();
  await page.waitForTimeout(700);
  if (!(await page.locator('.cf-main').isVisible())) {
    failures.push('data descent final CTA did not open the analysis setup');
  }
  await context.close();
}

// 6. Analysis setup: four steps, stateful options, live KPI and workbench handoff.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(1800);
  const entry = await page.evaluate(() => ({
    step: document.querySelector('.cf-step-tab.is-current .cf-step-label')?.textContent?.trim(),
    kpi: document.querySelector('.cf-kpi-value')?.textContent?.trim(),
    canvas: Boolean(document.querySelector('.cf-artifact-host canvas')),
    fallback: Boolean(document.querySelector('.cf-artifact-fallback')),
    title: document.title,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));
  console.log('configure entry', JSON.stringify(entry));
  if (entry.step !== '对比时间') failures.push('configurator did not open on the compare-time step');
  if (entry.kpi !== '512') failures.push('configurator did not start with 512 rows compared');
  if (!entry.canvas || entry.fallback) failures.push('configurator evidence artifact did not render');
  if (entry.overflowX > 1) failures.push('configurator has horizontal overflow at desktop');
  if (entry.scrollHeight > entry.innerHeight + 80) failures.push('configurator should stay close to one desktop screen');

  await page.locator('.cf-option', { hasText: '最近 6 周对比前 6 周' }).click();
  await page.waitForTimeout(250);
  const allWeeks = await page.locator('.cf-kpi-value').innerText();
  if (allWeeks.trim() !== '768') failures.push('configurator window choice did not update rows compared');

  await page.locator('input[name="cf-window"][value="full"]').focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  const arrowChoice = await page.locator('.cf-kpi-value').innerText();
  if (arrowChoice.trim() !== '256') failures.push('configurator radio options did not respond to arrow keys');

  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(500);
  if ((await page.locator('.cf-step-tab.is-current .cf-step-label').innerText()).trim() !== '分析问题') {
    failures.push('configurator Next did not reach the questions step');
  }
  if ((await page.locator('.cf-kpi-value').innerText()).trim() !== '5 / 5') {
    failures.push('configurator did not start with all five skills selected');
  }
  for (const skill of ['归因', '异常']) {
    await page.locator('.cf-option--skill', { hasText: skill }).click();
  }
  await page.waitForTimeout(350);
  if ((await page.locator('.cf-kpi-value').innerText()).trim() !== '3 / 5') {
    failures.push('configurator skill selection did not update the live preview');
  }

  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(450);
  if ((await page.locator('.cf-step-tab.is-current .cf-step-label').innerText()).trim() !== '证据') {
    failures.push('configurator Next did not reach the Evidence step');
  }
  await page.locator('.cf-option', { hasText: '只看关键数字' }).click();
  await page.waitForTimeout(300);
  if ((await page.locator('.cf-kpi-value').innerText()).trim() !== '3') {
    failures.push('configurator evidence choice did not update the evidence-point KPI');
  }

  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(600);
  if (!(await page.locator('.cf-finish').isVisible())) failures.push('configurator finish panel is missing');
  if ((await page.locator('.cf-step-tab.is-current .cf-step-label').innerText()).trim() !== '报告') {
    failures.push('configurator Next did not reach the report-format step');
  }
  await page.locator('.cf-option', { hasText: '决策备忘' }).click();
  await page.waitForTimeout(300);
  if ((await page.locator('.cf-kpi-value').innerText()).trim() !== '决策备忘') {
    failures.push('configurator report choice did not update the finish preview');
  }
  await page.screenshot({ path: path.join(outDir, 'configure-qa-finish.png') });

  await page.getByRole('button', { name: '进入工作台', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 3000 });
  if (!(await page.locator('.wb-main').isVisible())) {
    failures.push('configurator finish did not open the workbench');
  }
  if (!page.url().endsWith('#/workbench')) failures.push('configurator finish landed on the wrong route');
  const configured = await page.evaluate(() => ({
    windowId: document.querySelector('.wb')?.getAttribute('data-window'),
    evidenceMode: document.querySelector('.wb')?.getAttribute('data-evidence-mode'),
    reportMode: document.querySelector('.wb')?.getAttribute('data-report-mode'),
    micro: document.querySelector('.wb-lead .micro')?.textContent?.trim(),
    insights: document.querySelectorAll('.insight').length,
    evidenceItems: document.querySelectorAll('.evidence-item').length,
    reportCount: document.querySelector('.wb-report-count')?.textContent?.trim(),
    kpis: Array.from(document.querySelectorAll('.kpi-value')).map((node) => node.textContent?.trim()),
    configureLink: document.querySelector('.wb-top-config')?.getAttribute('href'),
    lede: document.querySelector('.wb-lede')?.textContent?.trim(),
    titles: Array.from(document.querySelectorAll('.insight-title')).map((node) => node.textContent?.trim() ?? ''),
  }));
  console.log('configured workbench', JSON.stringify(configured));
  if (configured.windowId !== 'latest') failures.push('configured window did not reach the workbench');
  if (configured.evidenceMode !== 'headline') failures.push('configured evidence mode did not reach the workbench');
  if (configured.reportMode !== 'memo') failures.push('configured report mode did not reach the workbench');
  if (configured.micro !== '两周复盘') failures.push('configured window heading is missing in the workbench');
  if (configured.insights !== 3) failures.push(`configured skills should produce 3 findings, found ${configured.insights}`);
  if (configured.evidenceItems !== 3) failures.push(`headline evidence should show 3 evidence rows, found ${configured.evidenceItems}`);
  if (configured.reportCount !== '3') failures.push('selected skills were not adopted for the configured report');
  if (!configured.kpis.includes('98.7万')) failures.push('configured window did not recompute the KPI values');
  if (configured.configureLink !== '#/configure') failures.push('workbench reconfigure link is missing');
  if (!configured.lede || configured.lede === configured.titles.join('')) {
    failures.push('generated workbench lede is still a title list');
  }
  if (!configured.lede?.includes('单次咨询成本')) {
    failures.push('generated workbench lede should synthesize the efficiency finding');
  }
  await page.screenshot({ path: path.join(outDir, 'configure-qa-workbench.png') });

  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const configuredReport = await page.evaluate(() => ({
    reportMode: document.querySelector('.report-paper')?.getAttribute('data-report-mode'),
    findings: document.querySelectorAll('.paper-finding').length,
    figures: document.querySelectorAll('.paper-figure').length,
    closing: document.querySelectorAll('.paper-closing').length,
    evidence: document.querySelectorAll('.paper-evidence > div').length,
    hasMethod: (document.querySelector('.paper-footer')?.textContent ?? '').includes('阅读率 = '),
    standfirst: document.querySelector('.paper-standfirst')?.textContent?.trim(),
    titles: Array.from(document.querySelectorAll('.paper-finding h2')).map((node) => node.textContent?.trim() ?? ''),
    actions: Array.from(document.querySelectorAll('.paper-next li')).map((node) => ({
      type: node.querySelector('.next-type')?.textContent?.trim() ?? '',
      action: node.lastElementChild?.textContent?.trim() ?? '',
    })),
  }));
  console.log('configured report', JSON.stringify(configuredReport));
  if (configuredReport.reportMode !== 'memo') failures.push('configured report mode did not reach the report');
  if (configuredReport.findings !== 3) failures.push('configured report should contain 3 findings');
  if (configuredReport.figures !== 0) failures.push('decision memo should not render charts');
  if (configuredReport.closing !== 0) failures.push('decision memo should not render its closing');
  if (configuredReport.evidence !== 3) failures.push('headline evidence mode did not reach the report');
  if (configuredReport.hasMethod) failures.push('decision memo should not render the method note');
  if (!configuredReport.standfirst || configuredReport.standfirst === configuredReport.titles.join('')) {
    failures.push('generated report standfirst is still a title list');
  }
  if (!configuredReport.standfirst?.includes('单次咨询成本')) {
    failures.push('generated report standfirst should synthesize the efficiency finding');
  }
  const configuredAction = (type) =>
    configuredReport.actions.find((item) => item.type === type)?.action ?? '';
  const configuredTrendAction = configuredAction('趋势');
  if (
    !configuredTrendAction.includes('整体阅读率持平') ||
    !configuredTrendAction.includes('推荐渠道里的视频') ||
    !configuredTrendAction.includes('个百分点')
  ) {
    failures.push('flat-window trend action did not name the offsetting content × channel moves');
  }
  const configuredStructureAction = configuredAction('结构');
  if (
    !configuredStructureAction.includes('新增 90 条') ||
    !configuredStructureAction.includes('¥2.12')
  ) {
    failures.push('structure action did not quantify the growing channel or its cost cap');
  }
  const configuredEfficiencyAction = configuredAction('效率');
  if (
    !configuredEfficiencyAction.includes('单次咨询成本下降') ||
    !configuredEfficiencyAction.includes('活动渠道里的视频')
  ) {
    failures.push('efficiency action did not name the costliest segment on a falling cost line');
  }
  await page.screenshot({ path: path.join(outDir, 'configure-qa-report.png') });
  await context.close();
}

// 6b. Caveat-first evidence and the working brief are applied to both product surfaces.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.locator('.cf-step-tab').nth(2).click();
  await page.waitForTimeout(350);
  await page.locator('.cf-option', { hasText: '先看边界' }).click();
  await page.locator('.cf-step-tab').nth(3).click();
  await page.waitForTimeout(350);
  await page.locator('.cf-option', { hasText: '工作简报' }).click();
  await page.getByRole('button', { name: '进入工作台', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
  await page.waitForTimeout(350);
  const workbench = await page.evaluate(() => ({
    caveatFirst: document.querySelector('.insight-copy')?.classList.contains('is-caveat-first'),
    charts: document.querySelectorAll('.insight-figure .chart').length,
    insights: document.querySelectorAll('.insight').length,
  }));
  console.log('brief workbench', JSON.stringify(workbench));
  if (!workbench.caveatFirst) failures.push('caveat-first evidence mode did not reach the workbench');
  if (workbench.charts !== 5 || workbench.insights !== 5) {
    failures.push('working brief workbench did not keep all findings and charts');
  }
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const report = await page.evaluate(() => ({
    mode: document.querySelector('.report-paper')?.getAttribute('data-report-mode'),
    figures: document.querySelectorAll('.paper-figure').length,
    closings: document.querySelectorAll('.paper-closing').length,
    method: (document.querySelector('.paper-footer')?.textContent ?? '').includes('阅读率 = '),
  }));
  console.log('brief report', JSON.stringify(report));
  if (report.mode !== 'brief') failures.push('working brief mode did not reach the report');
  if (report.figures !== 5) failures.push('working brief should keep all five charts');
  if (report.closings !== 1) failures.push('working brief should keep its closing');
  if (report.method) failures.push('working brief should not render the method note');
  await context.close();
}

// 6c. Reduced motion: configurator step content stays visible and animations rest.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const reduced = await page.evaluate(() => {
    const body = document.querySelector('.cf-step-body');
    const reveal = document.querySelector('.cf-circle-reveal');
    return {
      bodyAnimation: body ? getComputedStyle(body).animationName : null,
      revealAnimation: reveal ? getComputedStyle(reveal).animationName : null,
      visible: Boolean(body && body.getBoundingClientRect().height > 0),
      canvas: Boolean(document.querySelector('.cf-artifact-host canvas')),
    };
  });
  console.log('configure reduced', JSON.stringify(reduced));
  if (reduced.bodyAnimation !== 'none' || reduced.revealAnimation !== 'none') {
    failures.push('configurator motion is still running under reduced motion');
  }
  if (!reduced.visible || !reduced.canvas) {
    failures.push('configurator reduced-motion state is missing content or artifact');
  }
  await context.close();
}

// 6d. CSV upload: infer the schema, correct a missed mapping, and carry the table into both surfaces.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  const uploadDates = [
    '2026-09-21',
    '2026-09-28',
    '2026-10-05',
    '2026-10-12',
    '2026-10-19',
    '2026-10-26',
    '2026-11-02',
    '2026-11-09',
  ];
  const uploadRows = [];
  uploadDates.forEach((date, index) => {
    uploadRows.push(
      `"${date}","Video","Search",${1000 + index * 40},${420 - index * 8},${100 + index * 4},${22 + index}`,
    );
    uploadRows.push(
      `"${date}","Image + text","Recommendation",${1200 - index * 20},${520 - index * 9},${150 + index * 3},${31 - index * 2}`,
    );
  });
  const manualCsv = ['date,format,channel,impressions,reads,spend,bookings', ...uploadRows].join('\n');

  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.locator('.cf-source-button').click();
  await page.waitForSelector('.di-panel');
  const dialogEntry = await page.evaluate(() => ({
    modal: Boolean(document.querySelector('.di-panel')),
    title: document.querySelector('#di-title')?.textContent,
  }));
  console.log('upload dialog', JSON.stringify(dialogEntry));
  if (!dialogEntry.modal) failures.push('upload dialog did not open');

  await page.locator('.di-panel input[type="file"]').setInputFiles({
    name: 'qa-upload.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(manualCsv, 'utf8'),
  });
  await page.waitForSelector('.di-map-group');
  const inferred = await page.evaluate(() => ({
    leads: document.querySelector('#di-select-leads')?.value,
    count: document.querySelector('.di-count')?.textContent?.replace(/\s+/g, ' ').trim(),
    applyDisabled: document.querySelector('.di-actions .di-button--primary')?.hasAttribute('disabled'),
    required: document.querySelectorAll('.di-map-group:first-of-type .di-field').length,
    optional: document.querySelectorAll('.di-map-group:nth-of-type(2) .di-field').length,
  }));
  console.log('upload inferred', JSON.stringify(inferred));
  if (inferred.leads !== '') failures.push('upload inference should have missed the unmapped leads column');
  if (inferred.applyDisabled !== true) failures.push('upload apply should be disabled while a required field is unmapped');
  if (inferred.required !== 7 || inferred.optional !== 3) {
    failures.push('upload dialog did not show the expected required/optional field groups');
  }

  await page.locator('#di-select-leads').selectOption({ label: 'bookings' });
  await page.waitForSelector('.di-ready');
  const corrected = await page.evaluate(() => ({
    count: document.querySelector('.di-count')?.textContent?.replace(/\s+/g, ' ').trim(),
    ready: Boolean(document.querySelector('.di-ready')),
    applyDisabled: document.querySelector('.di-actions .di-button--primary')?.hasAttribute('disabled'),
  }));
  console.log('upload corrected', JSON.stringify(corrected));
  if (corrected.applyDisabled !== false) failures.push('upload apply did not enable after mapping the leads column');
  await page.screenshot({ path: path.join(outDir, 'upload-qa-dialog.png') });

  await page.getByRole('button', { name: '使用这张表', exact: true }).click();
  await page.waitForSelector('.di-panel', { state: 'detached' });
  await page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'upload');
  const uploaded = await page.evaluate(() => ({
    source: document.querySelector('.cf')?.getAttribute('data-source'),
    name: document.querySelector('.cf-source-name')?.textContent,
    meta: document.querySelector('.cf-source-meta')?.textContent,
    kpi: document.querySelector('.cf-kpi-value')?.textContent,
    windows: document.querySelectorAll('input[name="cf-window"]').length,
    windowLabels: Array.from(document.querySelectorAll('.cf-source ~ .cf-options .cf-option-label')).map((item) => item.textContent),
    chip: document.querySelector('.cf-chip')?.textContent,
  }));
  console.log('upload applied', JSON.stringify(uploaded));
  if (uploaded.source !== 'upload') failures.push('uploaded dataset did not reach the configurator');
  if (uploaded.kpi !== '16') failures.push('uploaded dataset did not recompute the rows-compared KPI');
  if (uploaded.windows !== 2) failures.push('an 8-week upload should expose two comparison windows');
  if (uploaded.meta !== '16 行 · 8 周') failures.push('uploaded dataset summary is incorrect');
  if (!uploaded.chip?.includes('上传文件')) failures.push('configurator chip did not report the uploaded CSV');
  await page.screenshot({ path: path.join(outDir, 'upload-qa-config.png') });

  await page.locator('.cf-step-tab').nth(3).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: '进入工作台', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
  await page.waitForTimeout(400);
  const workbench = await page.evaluate(() => ({
    source: document.querySelector('.wb')?.getAttribute('data-dataset-source'),
    title: document.querySelector('.wb-dataset-title')?.textContent,
    file: document.querySelector('.wb-dataset-file')?.textContent,
    tags: Array.from(document.querySelectorAll('.wb-tags span')).map((item) => item.textContent),
    agent: Array.from(document.querySelectorAll('.agent-detail')).map((item) => item.textContent?.replace(/\s+/g, ' ').trim()),
    chip: document.querySelector('.wb-chip')?.textContent,
    formulas: document.querySelectorAll('.formula-list > div').length,
    insights: document.querySelectorAll('.insight').length,
    lede: document.querySelector('.wb-lede')?.textContent?.trim(),
    titles: Array.from(document.querySelectorAll('.insight-title')).map((node) => node.textContent?.trim() ?? ''),
  }));
  console.log('upload workbench', JSON.stringify(workbench));
  if (workbench.source !== 'upload') failures.push('uploaded dataset did not reach the workbench');
  if (workbench.title !== '上传的数据表') failures.push('workbench dataset title did not switch to the uploaded table');
  if (workbench.file !== 'qa-upload.csv') failures.push('workbench does not show the uploaded file name');
  if (workbench.agent[0] !== '1. 16 行 · 7 个字段') failures.push('workbench does not show the uploaded field count');
  if (workbench.agent[1] !== '2. 2 个维度 · 4 个度量') failures.push('workbench does not reflect the uploaded schema dimensions/measures');
  if (workbench.formulas !== 2) failures.push('workbench should hide the engagement formula when engagements were not mapped');
  if (workbench.insights !== 5) failures.push('workbench should still run all five findings on the upload');
  if (!workbench.chip?.includes('上传文件')) failures.push('workbench chip did not report the uploaded CSV');
  if (!workbench.lede || workbench.lede === workbench.titles.join('')) {
    failures.push('uploaded workbench lede is still a title list');
  }
  if (!workbench.lede?.includes('单次咨询成本')) {
    failures.push('uploaded workbench lede should synthesize the efficiency finding');
  }
  await page.screenshot({ path: path.join(outDir, 'upload-qa-workbench.png') });

  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const report = await page.evaluate(() => ({
    source: document.querySelector('.report-page')?.getAttribute('data-dataset-source'),
    sourceLine: document.querySelector('.paper-source')?.textContent,
    method: document.querySelector('.paper-footer p')?.textContent,
    prototype: document.querySelector('.paper-prototype')?.textContent,
    standfirst: document.querySelector('.paper-standfirst')?.textContent?.trim(),
    titles: Array.from(document.querySelectorAll('.paper-finding h2')).map((node) => node.textContent?.trim() ?? ''),
    caveats: Array.from(document.querySelectorAll('.paper-caveat')).map((node) => node.textContent?.trim() ?? ''),
    actions: Array.from(document.querySelectorAll('.paper-next li')).map((node) => ({
      type: node.querySelector('.next-type')?.textContent?.trim() ?? '',
      action: node.lastElementChild?.textContent?.trim() ?? '',
    })),
  }));
  console.log('upload report', JSON.stringify(report));
  if (report.source !== 'upload') failures.push('uploaded dataset did not reach the report');
  if (!report.sourceLine?.includes('qa-upload.csv')) failures.push('report source does not name the uploaded file');
  if (!report.method?.includes('上传文件')) failures.push('report method does not describe the uploaded source');
  if (!report.prototype?.includes('上传 CSV')) failures.push('report prototype label did not switch for an upload');
  if (!report.standfirst || report.standfirst === report.titles.join('')) {
    failures.push('uploaded report standfirst is still a title list');
  }
  if (!report.standfirst?.includes('单次咨询成本')) {
    failures.push('uploaded report standfirst should synthesize the efficiency finding');
  }
  const anomalyAction = report.actions.find((item) => item.type === '异常')?.action ?? '';
  if (!anomalyAction.includes('搜索') || !anomalyAction.includes('11 月 9 日') || anomalyAction.includes('推荐')) {
    failures.push('generated anomaly action did not follow the uploaded anomaly segment');
  }
  const driverAction = report.actions.find((item) => item.type === '归因')?.action ?? '';
  if (driverAction.includes('话题')) {
    failures.push('driver action mentioned a topic dimension that was not mapped');
  }
  const trendAction = report.actions.find((item) => item.type === '趋势')?.action ?? '';
  if (
    !trendAction.includes('搜索渠道里的视频') ||
    !trendAction.includes('7.7 个百分点') ||
    trendAction.includes('下滑最多的内容类型')
  ) {
    failures.push('trend action did not name the uploaded read-through mover and its point change');
  }
  if (
    !driverAction.includes('推荐渠道里的图文') ||
    !driverAction.includes('最大的渠道贡献项')
  ) {
    failures.push('driver action did not name the largest channel inside the driver content');
  }
  if (!anomalyAction.includes('中位数') || !anomalyAction.includes('6.9 个百分点')) {
    failures.push('anomaly action did not quantify the gap to its median');
  }
  const structureAction = report.actions.find((item) => item.type === '结构')?.action ?? '';
  if (
    !structureAction.includes('新增 16 条咨询') ||
    !structureAction.includes('¥4.44')
  ) {
    failures.push('structure action did not quantify the added leads or its cost cap');
  }
  const efficiencyAction = report.actions.find((item) => item.type === '效率')?.action ?? '';
  if (
    !efficiencyAction.includes('推荐渠道里的图文') ||
    !efficiencyAction.includes('最贵的内容 × 渠道组合') ||
    !efficiencyAction.includes('57.7%')
  ) {
    failures.push('efficiency action did not name the costliest uploaded segment');
  }
  if (!report.caveats[1]?.includes('图文') || report.caveats[1]?.includes('视频')) {
    failures.push('driver caveat did not name the actual uploaded driver');
  }
  if (!report.caveats[3]?.includes('上传表')) {
    failures.push('structure caveat still described the bundled sample instead of the upload');
  }
  await page.screenshot({ path: path.join(outDir, 'upload-qa-report.png') });

  await page.locator('.report-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
  await page.locator('.wb-top-config').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.cf')));
  await page.waitForTimeout(400);
  await page.locator('.cf-source-link').click();
  await page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'sample');
  const reset = await page.evaluate(() => ({
    source: document.querySelector('.cf')?.getAttribute('data-source'),
    name: document.querySelector('.cf-source-name')?.textContent,
    kpi: document.querySelector('.cf-kpi-value')?.textContent,
    windows: document.querySelectorAll('input[name="cf-window"]').length,
    chip: document.querySelector('.cf-chip')?.textContent,
  }));
  console.log('upload reset', JSON.stringify(reset));
  if (reset.name !== '合成样本' || reset.kpi !== '512' || reset.windows !== 3) {
    failures.push('Use sample did not restore the bundled sample');
  }
  if (!reset.chip?.includes('固定样本')) failures.push('configurator chip did not return to the fixed sample');
  await context.close();
}

// 6e. CSV validation: a bad metric blocks apply and Escape closes the dialog.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  const invalidCsv = [
    'date,format,channel,impressions,reads,leads,spend',
    '2026-09-21,Video,Search,1000,400,20,100',
    '2026-09-28,Video,Search,many,400,20,100',
    '2026-10-05,Video,Search,1000,400,20,100',
    '2026-10-12,Video,Search,1000,400,20,100',
  ].join('\n');
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.locator('.cf-source-button').click();
  await page.waitForSelector('.di-panel');
  await page.locator('.di-panel input[type="file"]').setInputFiles({
    name: 'bad-value.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(invalidCsv, 'utf8'),
  });
  await page.waitForSelector('.di-issues');
  const invalid = await page.evaluate(() => ({
    issues: Array.from(document.querySelectorAll('.di-issues li')).map((item) => item.textContent),
    applyDisabled: document.querySelector('.di-actions .di-button--primary')?.hasAttribute('disabled'),
    count: document.querySelector('.di-count')?.textContent?.replace(/\s+/g, ' ').trim(),
  }));
  console.log('upload invalid metric', JSON.stringify(invalid));
  if (invalid.applyDisabled !== true) failures.push('upload with a non-numeric metric should remain disabled');
  if (!invalid.issues.some((message) => message?.includes('不是'))) {
    failures.push('upload validation did not report the invalid numeric value');
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector('.di-panel', { state: 'detached' });
  await context.close();
}

// 6f. English generated synthesis: alternate window reads as a summary, not joined titles.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 }, 'en-US');
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.locator('.cf-option', { hasText: 'Recent 6 vs prior 6' }).click();
  await page.locator('.cf-step-tab').nth(3).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Enter workbench', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')));
  await page.waitForTimeout(300);
  const workbench = await page.evaluate(() => ({
    lede: document.querySelector('.wb-lede')?.textContent?.trim(),
    titles: Array.from(document.querySelectorAll('.insight-title')).map((node) => node.textContent?.trim() ?? ''),
  }));
  console.log('english generated workbench', JSON.stringify(workbench));
  if (!workbench.lede || workbench.lede === workbench.titles.join(' ')) {
    failures.push('English generated lede is still a title list');
  }
  if (!workbench.lede?.includes('read-through fell 2.2 points')) {
    failures.push('English generated lede is missing the trend synthesis');
  }
  if (!workbench.lede?.includes('Video was the biggest drag on leads')) {
    failures.push('English generated lede is missing the driver synthesis');
  }
  if (!workbench.lede?.includes('A lead now costs')) {
    failures.push('English generated lede is missing the efficiency synthesis');
  }
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const reportStandfirst = await page.locator('.paper-standfirst').innerText();
  if (reportStandfirst.trim() !== workbench.lede) {
    failures.push('generated report standfirst did not reuse the English synthesis');
  }
  const reportActions = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.paper-next li')).map((node) => ({
      type: node.querySelector('.next-type')?.textContent?.trim() ?? '',
      action: node.lastElementChild?.textContent?.trim() ?? '',
    })),
  );
  console.log('english generated actions', JSON.stringify(reportActions));
  const englishAction = (type) =>
    reportActions.find((item) => item.type === type)?.action ?? '';
  const englishTrend = englishAction('Trend');
  const englishDriver = englishAction('Driver');
  const englishAnomaly = englishAction('Anomaly');
  const englishStructure = englishAction('Structure');
  const englishEfficiency = englishAction('Efficiency');
  if (
    !englishTrend.includes('Video on Recommendation') ||
    !englishTrend.includes('5.8 pp') ||
    !englishTrend.includes('31.9% → 26.1%')
  ) {
    failures.push('English trend action did not name the segment read-through mover');
  }
  if (
    !englishDriver.includes('Video on Recommendation') ||
    !englishDriver.includes('largest channel contributor') ||
    !englishDriver.includes('55%') ||
    !englishDriver.includes('2,352')
  ) {
    failures.push('English driver action did not quantify the largest channel inside the driver');
  }
  if (
    !englishAnomaly.includes('17.3 pp below') ||
    !englishAnomaly.includes('12-week median')
  ) {
    failures.push('English anomaly action did not quantify the gap to its median');
  }
  if (
    !englishStructure.includes('added 505 leads') ||
    !englishStructure.includes('3,075') ||
    !englishStructure.includes('¥2.55')
  ) {
    failures.push('English structure action did not quantify channel gain and cost cap');
  }
  if (
    !englishEfficiency.includes('Video on Campaign') ||
    !englishEfficiency.includes('¥6.60 per lead') ||
    !englishEfficiency.includes('costliest active content × channel segment')
  ) {
    failures.push('English efficiency action did not name the costliest segment');
  }
  await context.close();
}

// 6g. Local session persistence: reload restores the uploaded table, request and adopted subset; Use sample clears it.
{
  const { context, page } = await newOfflinePage({ width: 1440, height: 900 });
  const persistedCsv = fs.readFileSync(path.join(root, 'data', 'content-growth-weekly.csv'));
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.locator('.cf-source-button').click();
  await page.waitForSelector('.di-panel');
  await page.locator('.di-panel input[type="file"]').setInputFiles({
    name: 'persisted-sample.csv',
    mimeType: 'text/csv',
    buffer: persistedCsv,
  });
  await page.waitForSelector('.di-ready', { timeout: 10000 });
  await page.getByRole('button', { name: '使用这张表', exact: true }).click();
  await page.waitForSelector('.di-panel', { state: 'detached' });
  await page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'upload');

  await page.locator('.cf-option', { hasText: '最近 2 周对比前 2 周' }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(450);
  for (const skill of ['归因', '异常']) {
    await page.locator('.cf-option--skill', { hasText: skill }).click();
  }
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(350);
  await page.locator('.cf-option', { hasText: '先看边界' }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: '下一步', exact: true }).click();
  await page.waitForTimeout(450);
  await page.locator('.cf-option', { hasText: '工作简报' }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: '进入工作台', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 5000 });
  await page.waitForTimeout(400);
  await page.locator('.adopt-button').last().click();
  await page.waitForTimeout(500);

  const readSession = () =>
    page.evaluate(() => ({
      source: document.querySelector('.wb')?.getAttribute('data-dataset-source'),
      windowId: document.querySelector('.wb')?.getAttribute('data-window'),
      evidenceMode: document.querySelector('.wb')?.getAttribute('data-evidence-mode'),
      reportMode: document.querySelector('.wb')?.getAttribute('data-report-mode'),
      micro: document.querySelector('.wb-lead .micro')?.textContent?.trim(),
      insights: document.querySelectorAll('.insight').length,
      reportCount: document.querySelector('.wb-report-count')?.textContent?.trim(),
      file: document.querySelector('.wb-dataset-file')?.textContent,
      note: document.querySelector('.wb-side-note')?.textContent?.replace(/\s+/g, ' ').trim(),
    }));
  const beforeReload = await readSession();
  console.log('persistence before reload', JSON.stringify(beforeReload));
  if (
    beforeReload.source !== 'upload' ||
    beforeReload.windowId !== 'latest' ||
    beforeReload.evidenceMode !== 'caveat' ||
    beforeReload.reportMode !== 'brief' ||
    beforeReload.insights !== 3 ||
    beforeReload.reportCount !== '2'
  ) {
    failures.push('persistence fixture did not reach the expected pre-reload state');
  }

  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 5000 });
  await page.waitForTimeout(350);
  const afterReload = await readSession();
  console.log('persistence after reload', JSON.stringify(afterReload));
  if (
    afterReload.source !== 'upload' ||
    afterReload.windowId !== 'latest' ||
    afterReload.evidenceMode !== 'caveat' ||
    afterReload.reportMode !== 'brief' ||
    afterReload.micro !== '两周复盘' ||
    afterReload.insights !== 3 ||
    afterReload.reportCount !== '2' ||
    afterReload.file !== 'persisted-sample.csv'
  ) {
    failures.push('reload did not restore the uploaded table, request and adopted subset');
  }
  if (!afterReload.note?.includes('保存在这个浏览器')) {
    failures.push('restored upload does not explain its local storage');
  }

  await page.locator('.wb-top-config').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.cf')));
  await page.waitForTimeout(450);
  const storedConfig = await page.evaluate(() => ({
    source: document.querySelector('.cf')?.getAttribute('data-source'),
    name: document.querySelector('.cf-source-name')?.textContent?.trim(),
  }));
  if (storedConfig.source !== 'upload' || storedConfig.name !== 'persisted-sample.csv') {
    failures.push('configurator did not reopen with the restored upload');
  }
  await page.locator('.cf-source-link').click();
  await page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'sample');
  await page.locator('.cf-step-tab').nth(3).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: '进入工作台', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  const cleared = await readSession();
  console.log('persistence after clear', JSON.stringify(cleared));
  if (
    cleared.source !== 'sample' ||
    cleared.windowId !== 'review' ||
    cleared.micro !== '四周复盘' ||
    cleared.insights !== 5 ||
    cleared.reportCount !== '5'
  ) {
    failures.push('Use sample did not clear the saved upload or return to defaults after reload');
  }
  await context.close();
}

// 7. Responsive checks: no horizontal overflow at the target widths.
for (const [label, width, height] of [
  ['desktop', 1440, 900],
  ['laptop', 1024, 768],
  ['tablet', 768, 1024],
  ['mobile', 390, 844],
]) {
  const { context, page } = await newOfflinePage({ width, height });
  await page.goto(`${fileUrl}#/workbench`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  console.log(label, 'workbench overflow', metrics);
  if (metrics.scrollWidth > metrics.innerWidth + 1) {
    failures.push(`${label}: horizontal overflow on workbench (${metrics.scrollWidth} > ${metrics.innerWidth})`);
  }
  await page.screenshot({ path: path.join(outDir, `workbench-${label}.png`) });
  for (const [route, selector] of [
    ['/report', '.report-paper, .report-empty'],
    ['/guide', '.guide-main'],
    ['/configure', '.cf-main'],
  ]) {
    await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    if (m.scrollWidth > m.innerWidth + 1) {
      failures.push(`${label}: horizontal overflow on ${route} (${m.scrollWidth} > ${m.innerWidth})`);
    }
    if (!(await page.locator(selector).first().isVisible())) {
      failures.push(`${label}: ${route} main content is not visible`);
    }
  }
  await page.goto(`${fileUrl}#/configure`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.locator('.cf-step-tab').nth(3).click();
  await page.waitForTimeout(400);
  const finishMetrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (finishMetrics.scrollWidth > finishMetrics.innerWidth + 1) {
    failures.push(`${label}: horizontal overflow on configurator finish (${finishMetrics.scrollWidth} > ${finishMetrics.innerWidth})`);
  }
  if (!(await page.locator('.cf-finish').isVisible())) {
    failures.push(`${label}: configurator finish panel is not visible`);
  }
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(4200);
  const heroMetrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    canvas: Boolean(document.querySelector('canvas.hero-petals')),
    ready: Boolean(document.querySelector('.hero--ready')),
  }));
  console.log(label, 'hero overflow', heroMetrics);
  if (heroMetrics.scrollWidth > heroMetrics.innerWidth + 1) {
    failures.push(`${label}: horizontal overflow on hero (${heroMetrics.scrollWidth} > ${heroMetrics.innerWidth})`);
  }
  if (!heroMetrics.canvas || !heroMetrics.ready) {
    failures.push(`${label}: hero canvas or ready state is missing`);
  }
  await page.screenshot({ path: path.join(outDir, `hero-${label}.png`) });
  await context.close();
}

console.log('external requests', external.length ? external : 'none');
console.log('requests', requests.length);
console.log('console errors', consoleErrors.length ? consoleErrors : 'none');
console.log('failures', failures.length ? failures : 'none');
await browser.close();
if (failures.length) process.exitCode = 1;
