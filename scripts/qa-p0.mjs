import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'shots');
fs.mkdirSync(outDir, { recursive: true });
const failures = [];
const browser = await chromium.launch({ channel: 'msedge', headless: true });

// A working clipboard stub records the copied summary so the test can read it back.
const clipboardInit = () => {
  window.__copiedSummary = null;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text) => { window.__copiedSummary = text; } },
  });
};

// 1. The instrument-bench home renders offline: three entries, an accent
//    button, a claim, and none of the removed loader/canvas scene.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  const page = await context.newPage();
  page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`));
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const home = await page.evaluate(() => ({
    home: Boolean(document.querySelector('.home')),
    claim: document.querySelector('.home-claim')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    entries: document.querySelectorAll('.home-entries .entry').length,
    primaryTag: document.querySelector('.entry--primary')?.tagName ?? null,
    primaryText: document.querySelector('.entry--primary')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    canvas: Boolean(document.querySelector('.northline canvas')),
    loader: Boolean(document.querySelector('.loader')),
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  console.log('home', JSON.stringify(home));
  if (!home.home || !home.claim) failures.push('home did not boot');
  if (home.entries !== 3) failures.push('home should expose three entry points');
  if (home.primaryTag !== 'BUTTON') failures.push('home primary entry should be a native button');
  if (!home.primaryText.includes('用样例数据开始')) failures.push('home primary entry label is missing');
  if (home.canvas || home.loader) failures.push('home still mounts the removed loader/canvas scene');
  if (home.width > home.viewport) failures.push('home overflows horizontally at 1440px');
  await page.locator('.entry--primary').hover();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'p0-home.png') });
  await context.close();
}

// 2. The primary entry hands off to the sample workbench with zero selected
//    findings, then the full adopt/undo/audit/report/copy loop is exercised.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  await context.addInitScript(clipboardInit);
  const page = await context.newPage();
  page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`));
  await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.locator('.entry--primary').click();
  await page.waitForFunction(
    () => location.hash === '#/workbench' && Boolean(document.querySelector('.wb-main')),
    null,
    { timeout: 6000 },
  );
  await page.waitForTimeout(500);
  if ((await page.locator('.adopt-button[aria-pressed="true"]').count()) !== 0) {
    failures.push('sample start should have 0 selected');
  }
  await page.locator('.insight').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(outDir, 'p0-workbench-audit-hint.png') });
  if ((await page.locator('.audit-annotation').innerText()).includes('67%')) {
    // The annotation must come from the first visible finding, not a hard-coded 67%.
    failures.push('first audit annotation is hard-coded to 67%');
  }

  const driverCard = page.locator('.insight--driver');
  await driverCard.locator('.adopt-button').click();
  await page.waitForTimeout(200);
  if (!(await driverCard.locator('.adopt-button').innerText()).includes('已加入')) {
    failures.push('adopt button did not confirm addition');
  }
  if ((await page.locator('.wb-report-count').innerText()).trim() !== '1') {
    failures.push('report count did not become 1');
  }
  await page.locator('.wb-undo button').click();
  await page.waitForTimeout(200);
  if ((await page.locator('.wb-report-count').innerText()).trim() !== '0') {
    failures.push('undo did not restore 0 selected');
  }
  if ((await driverCard.locator('.adopt-button').innerText()).includes('已加入')) {
    failures.push('undo did not restore the add label');
  }

  await driverCard.locator('.audit-button').click();
  await page.waitForTimeout(350);
  if (!(await driverCard.locator('.insight-audit').innerText()).includes('66.6667%')) {
    failures.push('driver audit formula missing');
  }
  await page.screenshot({ path: path.join(outDir, 'p0-workbench-audit-open.png') });

  await driverCard.locator('.adopt-button').click();
  await page.locator('.wb-top-report').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
  await page.getByRole('button', { name: '编辑', exact: true }).click();
  const manualTitle = '我的手动标题：测试保留';
  await page.locator('textarea.paper-title-input').fill(manualTitle);
  const standfirstInput = page.locator('textarea').nth(1);
  await standfirstInput.fill('我的手动导语，含我自己的话。');
  await page.getByRole('button', { name: '完成', exact: true }).click();
  await page.locator('.report-back').click();
  await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 6000 });
  await page.locator('.insight--anomaly .adopt-button').click();
  await page.goto(`${fileUrl}#/report`, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
  await page.waitForTimeout(300);
  if ((await page.locator('textarea.paper-title-input').count()) === 0) {
    const shownTitle = await page.locator('.paper-title').innerText();
    if (shownTitle.trim() !== manualTitle) failures.push('manual report title was overwritten when findings changed');
  } else if ((await page.locator('textarea.paper-title-input').inputValue()) !== manualTitle) {
    failures.push('manual report title was overwritten when findings changed');
  }
  if (!(await page.locator('.report-stale').isVisible())) failures.push('stale manual wording notice did not appear');
  await page.screenshot({ path: path.join(outDir, 'p0-report-manual-protected.png') });

  await page.getByRole('button', { name: '复制周会摘要', exact: true }).click();
  await page.waitForTimeout(300);
  const copiedStatus = await page.locator('.report-copy-status').innerText();
  const copied = await page.evaluate(() => window.__copiedSummary);
  const selectedTitles = await page.locator('.paper-finding h2').allInnerTexts();
  console.log('copy status', copiedStatus);
  if (!copiedStatus.includes('已复制')) failures.push('copy success message missing');
  if (!copied || !copied.includes(manualTitle) || !selectedTitles.every((title) => copied.includes(title))) {
    failures.push('copied summary does not match the manual title and selected findings');
  }
  // The appended anomaly finding must be in the copied summary; the trend finding was never selected in this run.
  if (!copied || !copied.includes('有一周打破了规律')) failures.push('copied summary missed the newly added finding');
  if (copied && copied.includes('曝光持平，阅读率在下滑')) failures.push('copied summary leaked an unselected finding');

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('cannot write'); } },
    });
    document.execCommand = () => false;
  });
  await page.getByRole('button', { name: '复制周会摘要', exact: true }).click();
  await page.waitForTimeout(300);
  const failedStatus = await page.locator('.report-copy-status').innerText();
  if (!failedStatus.includes('复制失败') || failedStatus.includes('已复制')) failures.push('copy failure state is wrong');

  await context.close();
}

// 3. The preset sample report opens with five preselected findings and a label.
{
  const presetContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  const presetPage = await presetContext.newPage();
  await presetPage.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await presetPage.waitForTimeout(800);
  await presetPage.getByRole('button', { name: /查看预填样例报告/ }).click();
  await presetPage.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
  await presetPage.waitForTimeout(300);
  const preset = await presetPage.evaluate(() => ({
    findings: document.querySelectorAll('.paper-finding').length,
    note: document.querySelector('.report-preset-note')?.textContent?.trim() ?? '',
  }));
  console.log('preset report', preset);
  if (preset.findings !== 5 || !preset.note.includes('示例已预选')) failures.push('the preset sample report mode is not labelled');
  await presetContext.close();
}

// 4. The home must not overflow horizontally on a narrow phone viewport.
{
  const narrowContext = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'zh-CN' });
  const narrowPage = await narrowContext.newPage();
  await narrowPage.goto(`${fileUrl}#/`, { waitUntil: 'load' });
  await narrowPage.waitForTimeout(800);
  const narrow = await narrowPage.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    claim: document.querySelector('.home-claim')?.textContent?.trim() ?? '',
    entries: document.querySelectorAll('.home-entries .entry').length,
  }));
  console.log('narrow home', JSON.stringify(narrow));
  if (narrow.width > narrow.viewport) failures.push('home overflows horizontally at 375px');
  if (!narrow.claim || narrow.entries !== 3) failures.push('narrow home is missing the claim or entries');
  await narrowContext.close();
}

await browser.close();
console.log(failures.length ? failures : 'P0 checks passed');
if (failures.length) process.exitCode = 1;
