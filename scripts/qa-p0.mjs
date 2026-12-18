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
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
await context.addInitScript(() => {
  window.__copiedSummary = null;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text) => { window.__copiedSummary = text; } },
  });
});
const page = await context.newPage();
page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`));
await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
await page.waitForTimeout(2800);
await page.screenshot({ path: path.join(outDir, 'p0-home.png') });
const preview = await page.evaluate(() => {
  const root = document.querySelector('#example-finding-preview');
  if (!root) return null;
  const rows = Array.from(root.querySelectorAll('.finding-bar-row')).map((row) => ({
    label: row.querySelector('.finding-bar-label')?.textContent?.trim(),
    value: row.querySelector('.finding-bar-value')?.textContent?.trim(),
    width: parseFloat(row.querySelector('.finding-bar')?.style.width ?? '0'),
  }));
  const outside = root.cloneNode(true);
  outside.querySelector('#finding-share-formula')?.remove();
  const text = (node) => node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  return {
    eyebrow: text(root.querySelector('.finding-eyebrow')),
    period: text(root.querySelector('.finding-period')),
    title: text(root.querySelector('#example-finding-title')),
    answer: text(root.querySelector('.finding-answer')),
    next: text(root.querySelector('.finding-next')),
    rows,
    button: text(root.querySelector('.finding-check')),
    expanded: root.querySelector('.finding-check')?.getAttribute('aria-expanded'),
    formulaHidden: root.querySelector('#finding-share-formula')?.hasAttribute('hidden'),
    formulaText: text(root.querySelector('#finding-share-formula')),
    source: text(root.querySelector('.finding-source')),
    outsideText: text(outside),
    oldDatum: Boolean(root.querySelector('.finding-datum')),
    oldVein: Boolean(root.querySelector('.finding-vein')),
    workbenchLinkVisible: (() => {
      const link = root.querySelector('.finding-workbench-link');
      return Boolean(link && link.getClientRects().length > 0);
    })(),
  };
});
console.log('preview', preview);
if (!preview) {
  failures.push('example finding preview is missing');
} else {
  if (preview.eyebrow !== '周报分析示例 · 内置模拟数据') failures.push('preview top label is incorrect');
  if (preview.period !== '最近 4 周 vs 前 4 周') failures.push('preview comparison period is not separate or incorrect');
  if (preview.title !== '咨询量少了，先查哪类内容？') failures.push('preview question title is incorrect');
  if (!preview.answer.includes('先查视频。') || !preview.answer.includes('所有内容合计少了 3,285 条咨询') || !preview.answer.includes('其中视频少了 2,190 条') || !preview.answer.includes('约占总降幅的三分之二')) {
    failures.push('preview answer is not the computed sample answer');
  }
  if (!preview.next.includes('下一步：') || !preview.next.includes('把视频按渠道拆开，看减少的咨询主要来自哪里') || !preview.next.includes('不能断定是视频内容本身出了问题')) {
    failures.push('preview next step is missing or overstated');
  }
  const expected = [
    ['视频', '减少 2,190 条'],
    ['问答', '减少 616 条'],
    ['图文', '减少 467 条'],
    ['直播', '减少 12 条'],
  ];
  if (preview.rows.length !== 4 || preview.rows.some((row, index) => row.label !== expected[index][0] || row.value !== expected[index][1])) {
    failures.push('preview content breakdown rows or units are incorrect');
  }
  if (Math.abs(preview.rows[1].width / preview.rows[0].width - 616 / 2190) > 0.002) {
    failures.push('preview breakdown bars do not share one scale');
  }
  if (preview.button !== '查看视频降幅占比怎么算' || preview.expanded !== 'false' || preview.formulaHidden !== true || preview.workbenchLinkVisible) {
    failures.push('preview calculation disclosure is not closed by default');
  }
  if (preview.outsideText.includes('66.7%') || preview.oldDatum || preview.oldVein) {
    failures.push('preview still repeats the share in the top corner or uses the old screen');
  }
  if (!preview.source.includes('数据来源：内置模拟数据') || preview.outsideText.includes('不是写死的常量')) {
    failures.push('preview source or developer-note cleanup is wrong');
  }
}
await page.locator('.finding-check').click();
await page.waitForTimeout(150);
const expanded = await page.evaluate(() => {
  const root = document.querySelector('#example-finding-preview');
  const formula = root?.querySelector('#finding-share-formula');
  const link = root?.querySelector('.finding-workbench-link');
  return {
    button: root?.querySelector('.finding-check')?.textContent?.replace(/\s+/g, ' ').trim(),
    expanded: root?.querySelector('.finding-check')?.getAttribute('aria-expanded'),
    hidden: formula?.hasAttribute('hidden'),
    formula: formula?.textContent?.replace(/\s+/g, ' ').trim(),
    link: link?.textContent?.replace(/\s+/g, ' ').trim(),
    linkVisible: Boolean(link && link.getClientRects().length > 0),
  };
});
console.log('expanded formula', expanded);
if (expanded.expanded !== 'true' || expanded.hidden !== false || !expanded.formula?.includes('前 4 周视频咨询 7,912 条 − 最近 4 周 5,722 条 = 少了 2,190 条；') || !expanded.formula?.includes('视频少了 2,190 条 ÷ 全部内容净减少 3,285 条 ≈ 66.7%。')) {
  failures.push('expanded calculation does not show actual periods, values and formula');
}
if (!expanded.link?.includes('进入工作台，用这份示例自己分析 →') || !expanded.linkVisible) {
  failures.push('expanded calculation is missing the workbench entry');
}
await page.locator('#example-finding-preview').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await page.screenshot({ path: path.join(outDir, 'p0-preview.png') });
await page.locator('.finding-check').click();
await page.waitForTimeout(100);

const processStyle = await page.locator('.hero-process-button').evaluate((element) => {
  const style = getComputedStyle(element);
  const icon = element.querySelector('.hero-process-icon');
  const iconStyle = icon ? getComputedStyle(icon) : null;
  const rect = element.getBoundingClientRect();
  return {
    text: element.textContent?.trim(),
    height: rect.height,
    width: rect.width,
    scrollWidth: element.scrollWidth,
    background: style.backgroundColor,
    color: style.color,
    border: style.borderTopWidth,
    borderColor: style.borderTopColor,
    radius: style.borderRadius,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    whiteSpace: style.whiteSpace,
    textDecoration: style.textDecorationLine,
    iconWidth: iconStyle?.width,
    iconHeight: iconStyle?.height,
    iconBackground: iconStyle?.backgroundColor,
    iconColor: iconStyle?.color,
  };
});
console.log('calculation button', processStyle);
if (processStyle.text !== '看咨询降幅拆解示例') failures.push('calculation button text is not shortened correctly');
if (processStyle.height < 46 || processStyle.scrollWidth > processStyle.width + 1) failures.push('calculation button is too short or wraps');
if (processStyle.background !== 'rgba(31, 29, 31, 0.5)' || processStyle.color !== 'rgb(238, 239, 242)') failures.push('calculation button does not use the graphite secondary treatment');
if (processStyle.border !== '1px' || processStyle.borderColor !== 'rgba(238, 239, 242, 0.68)') failures.push('calculation button border is wrong');
if (processStyle.radius !== '999px' || processStyle.fontSize !== '14px' || processStyle.fontWeight !== '500') failures.push('calculation button typography is wrong');
if (processStyle.whiteSpace !== 'nowrap' || processStyle.textDecoration !== 'none') failures.push('calculation button must stay on one line without underline');
if (processStyle.iconWidth !== '16px' || processStyle.iconHeight !== '16px' || processStyle.iconColor !== processStyle.color) {
  failures.push('calculation button icon does not match the new pill');
}
const desktopRow = await page.evaluate(() => {
  const primary = document.querySelector('.hero-primary')?.getBoundingClientRect();
  const process = document.querySelector('.hero-process-button')?.getBoundingClientRect();
  return {
    centerDiff: primary && process ? Math.abs((primary.top + primary.height / 2) - (process.top + process.height / 2)) : 999,
    gap: primary && process ? process.left - primary.right : -1,
    primaryRadius: document.querySelector('.hero-primary') ? getComputedStyle(document.querySelector('.hero-primary')).borderRadius : '',
  };
});
console.log('hero button row', desktopRow);
if (desktopRow.centerDiff > 2 || desktopRow.gap < 0) failures.push('calculation button is not beside the primary button');
if (desktopRow.primaryRadius !== '999px' || processStyle.radius !== desktopRow.primaryRadius) failures.push('the two hero buttons do not share the same pill rounding');
await page.locator('.hero-process-button').click();
await page.waitForTimeout(900);
const targetView = await page.evaluate(() => {
  const title = document.querySelector('#example-finding-title')?.getBoundingClientRect();
  const firstRow = document.querySelector('.finding-bar-row')?.getBoundingClientRect();
  return {
    titleTop: title?.top ?? -999,
    titleBottom: title?.bottom ?? -999,
    targetTop: firstRow?.top ?? -999,
    targetBottom: firstRow?.bottom ?? -999,
    height: window.innerHeight,
  };
});
console.log('calculation target view', targetView);
if (targetView.titleTop < 0 || targetView.titleBottom > targetView.height || targetView.targetTop < 0 || targetView.targetBottom > targetView.height) {
  failures.push('calculation button did not land on a visible title and first data point');
}

await page.locator('.hero-primary').click();
await page.waitForSelector('.cf[data-source="sample"][data-window="review"]');
await page.locator('.cf-step-tab').last().click();
await page.getByRole('button', { name: '重新分析', exact: true }).click();
await page.waitForFunction(() => location.hash === '#/workbench' && Boolean(document.querySelector('.wb-main')), null, { timeout: 6000 });
await page.waitForTimeout(500);
if ((await page.locator('.adopt-button[aria-pressed="true"]').count()) !== 0) failures.push('sample start should have 0 selected');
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
if (!(await driverCard.locator('.adopt-button').innerText()).includes('已加入 ✓')) failures.push('adopt button did not confirm addition');
if ((await page.locator('.wb-report-count').innerText()).trim() !== '1') failures.push('report count did not become 1');
await page.locator('.wb-undo button').click();
await page.waitForTimeout(200);
if ((await page.locator('.wb-report-count').innerText()).trim() !== '0') failures.push('undo did not restore 0 selected');
if ((await driverCard.locator('.adopt-button').innerText()).includes('已加入 ✓')) failures.push('undo did not restore the add label');

await driverCard.locator('.audit-button').click();
await page.waitForTimeout(350);
if (!(await driverCard.locator('.insight-audit').innerText()).includes('66.6667%')) failures.push('driver audit formula missing');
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
const selectedTitles = await page.locator('.paper-finding h3').allInnerTexts();
console.log('copy status', copiedStatus);
if (!copiedStatus.includes('✓ 已复制，可直接粘贴到周报')) failures.push('copy success message missing');
if (!copied || !copied.includes(manualTitle) || !selectedTitles.every((title) => copied.includes(title))) {
  failures.push('copied summary does not match the manual title and selected findings');
}
const missingTitle = await page.locator('.insight--trend').count();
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
if (!failedStatus.includes('复制失败') || failedStatus.includes('✓ 已复制')) failures.push('copy failure state is wrong');

await context.close();
const presetContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const presetPage = await presetContext.newPage();
await presetPage.goto(`${fileUrl}#/`, { waitUntil: 'load' });
await presetPage.waitForTimeout(2200);
await presetPage.getByRole('button', { name: /查看示例成稿/ }).click();
await presetPage.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
await presetPage.waitForTimeout(300);
const preset = await presetPage.evaluate(() => ({
  findings: document.querySelectorAll('.paper-finding').length,
  note: document.querySelector('.report-preset-note')?.textContent?.trim() ?? '',
}));
console.log('preset report', preset);
if (preset.findings !== 5 || !preset.note.includes('示例已预选')) failures.push('the preset sample report mode is not labelled');
await presetContext.close();

const narrowContext = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'zh-CN' });
const narrowPage = await narrowContext.newPage();
await narrowPage.goto(`${fileUrl}#/`, { waitUntil: 'load' });
await narrowPage.waitForTimeout(2600);
const narrowButton = await narrowPage.locator('.hero-process-button').evaluate((element) => {
  const rect = element.getBoundingClientRect();
  const primary = document.querySelector('.hero-primary')?.getBoundingClientRect();
  return {
    height: rect.height,
    width: rect.width,
    scrollWidth: element.scrollWidth,
    text: element.textContent?.trim(),
    centerDiff: primary ? Math.abs((primary.top + primary.height / 2) - (rect.top + rect.height / 2)) : 999,
    gap: primary ? rect.left - primary.right : -1,
    overflow: document.documentElement.scrollWidth > innerWidth,
  };
});
console.log('calculation button at 375', narrowButton);
if (narrowButton.text !== '看咨询降幅拆解示例' || narrowButton.height < 46 || narrowButton.scrollWidth > narrowButton.width + 1) {
  failures.push('calculation button does not fit on one line at 375px');
}
if (narrowButton.overflow) failures.push('the hero buttons overflow horizontally at 375px');
await narrowPage.locator('.hero-process-button').click();
await narrowPage.waitForTimeout(900);
const narrowView = await narrowPage.evaluate(() => {
  const title = document.querySelector('#example-finding-title')?.getBoundingClientRect();
  const target = document.querySelector('.finding-bar-row')?.getBoundingClientRect();
  return { titleTop: title?.top ?? -999, targetTop: target?.top ?? -999, height: innerHeight };
});
console.log('calculation target view at 375', narrowView);
if (narrowView.titleTop < 0 || narrowView.targetTop < 0) failures.push('calculation button scroll target is hidden at 375px');
await narrowContext.close();

await browser.close();
console.log(failures.length ? failures : 'P0 checks passed');
if (failures.length) process.exitCode = 1;
