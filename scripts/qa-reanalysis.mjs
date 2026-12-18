import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const failures = [];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
const page = await context.newPage();
page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`));
await page.goto(`${fileUrl}#/`, { waitUntil: 'load' });
await page.waitForTimeout(2400);
await page.getByRole('button', { name: '上传自己的 CSV', exact: true }).click();
await page.waitForSelector('.di-panel');
await page.locator('.di-panel input[type="file"]').setInputFiles({
  name: 'content-growth-weekly.csv',
  mimeType: 'text/csv',
  buffer: fs.readFileSync(path.join(root, 'data', 'content-growth-weekly.csv')),
});
await page.waitForSelector('.di-ready', { timeout: 15000 });
await page.locator('.di-actions .di-button--primary').click();
await page.waitForFunction(() => document.querySelector('.cf')?.getAttribute('data-source') === 'upload');
await page.waitForTimeout(500);
const uploadedInConfig = await page.evaluate(() => ({
  file: document.querySelector('.cf-source-name')?.textContent?.trim(),
  dialog: Boolean(document.querySelector('.di-panel')),
}));
if (!uploadedInConfig.file?.includes('content-growth-weekly.csv') || uploadedInConfig.dialog) {
  failures.push('uploaded CSV did not populate the configurator without re-uploading');
}

await page.locator('.cf-step-tab').nth(3).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: '重新分析', exact: true }).click();
await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 8000 });
await page.waitForTimeout(500);
const first = await page.evaluate(() => ({
  source: document.querySelector('.wb')?.getAttribute('data-dataset-source'),
  file: document.querySelector('.wb-dataset-file')?.textContent?.trim(),
  windowId: document.querySelector('.wb')?.getAttribute('data-window'),
  kpis: Array.from(document.querySelectorAll('.kpi-value')).map((node) => node.textContent?.trim() ?? ''),
  selected: document.querySelectorAll('.adopt-button[aria-pressed="true"]').length,
  topButton: document.querySelector('.wb-reanalyze--top')?.textContent?.replace(/\s+/g, ' ').trim(),
  bottomButton: Boolean(document.querySelector('.wb-reanalyze-bottom .wb-reanalyze')),
  topButtonStyle: (() => {
    const node = document.querySelector('.wb-reanalyze--top');
    if (!node) return null;
    const style = getComputedStyle(node);
    return { background: style.backgroundColor, color: style.color, radius: style.borderRadius };
  })(),
}));
console.log('uploaded analysis', first);
if (first.source !== 'upload' || first.file !== 'content-growth-weekly.csv') failures.push('uploaded CSV did not remain the active dataset');
if (first.selected !== 0) failures.push('fresh uploaded analysis should start with zero findings selected');
if (first.topButton !== '← 修改分析配置' || !first.bottomButton) failures.push('reanalyse entry is missing at the top or bottom');
if (first.topButtonStyle?.background !== 'rgba(31, 29, 31, 0.5)' || first.topButtonStyle?.color !== 'rgb(238, 239, 242)' || first.topButtonStyle?.radius !== '999px') {
  failures.push('reanalyse entry does not match the dark pill button style');
}

await page.locator('.wb-reanalyze--top').click();
await page.waitForFunction(() => Boolean(document.querySelector('.cf-main')), null, { timeout: 6000 });
await page.waitForTimeout(500);
const inEdit = await page.evaluate(() => ({
  source: document.querySelector('.cf')?.getAttribute('data-source'),
  file: document.querySelector('.cf-source-name')?.textContent?.trim(),
  dialog: Boolean(document.querySelector('.di-panel')),
  notice: document.querySelector('.cf-reanalysis')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  cancel: document.querySelector('.cf-reanalysis .cf-cancel-link')?.textContent?.trim() ?? '',
}));
console.log('reanalyse config', inEdit);
if (inEdit.source !== 'upload' || inEdit.file !== 'content-growth-weekly.csv' || inEdit.dialog) {
  failures.push('edit-config did not restore the uploaded dataset without re-upload');
}
if (!inEdit.notice.includes('当前结果会保留') || inEdit.cancel !== '取消，返回原结果') {
  failures.push('edit-config does not distinguish pending changes from the current result');
}

const option = page.locator('.cf-option', { hasText: '最近 6 周对比前 6 周' });
if ((await option.count()) === 0) failures.push('six-week comparison option is unavailable');
await option.first().click();
await page.locator('.cf-step-tab').nth(3).click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: '重新分析', exact: true }).click();
await page.waitForFunction(() => document.querySelector('.wb')?.getAttribute('data-window') === 'full', null, { timeout: 8000 });
await page.waitForTimeout(500);
const reanalysed = await page.evaluate(() => ({
  windowId: document.querySelector('.wb')?.getAttribute('data-window'),
  source: document.querySelector('.wb')?.getAttribute('data-dataset-source'),
  file: document.querySelector('.wb-dataset-file')?.textContent?.trim(),
  kpis: Array.from(document.querySelectorAll('.kpi-value')).map((node) => node.textContent?.trim() ?? ''),
  selected: document.querySelectorAll('.adopt-button[aria-pressed="true"]').length,
}));
console.log('reanalysed analysis', reanalysed);
if (reanalysed.windowId !== 'full' || reanalysed.source !== 'upload' || reanalysed.file !== 'content-growth-weekly.csv') {
  failures.push('re-analysis did not update the active comparison window');
}
if (reanalysed.kpis.join('|') === first.kpis.join('|')) failures.push('re-analysis did not recalculate the KPIs');
if (reanalysed.selected !== 0) failures.push('re-analysis unexpectedly changed the report selection');

await page.locator('.adopt-button').first().click();
await page.waitForTimeout(200);
await page.locator('.wb-top-report').click();
await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 8000 });
await page.getByRole('button', { name: '编辑', exact: true }).click();
const manualTitle = '手改标题：取消重新分析后仍保留';
await page.locator('textarea.paper-title-input').fill(manualTitle);
await page.getByRole('button', { name: '完成', exact: true }).click();
await page.locator('.report-back').click();
await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 6000 });
const beforeCancel = await page.evaluate(() => ({
  windowId: document.querySelector('.wb')?.getAttribute('data-window'),
  kpis: Array.from(document.querySelectorAll('.kpi-value')).map((node) => node.textContent?.trim() ?? ''),
  selected: document.querySelectorAll('.adopt-button[aria-pressed="true"]').length,
}));

await page.locator('.wb-reanalyze--top').click();
await page.waitForFunction(() => Boolean(document.querySelector('.cf-main')), null, { timeout: 6000 });
await page.waitForTimeout(400);
const cancelOption = page.locator('.cf-option', { hasText: '最近 2 周对比前 2 周' });
if ((await cancelOption.count()) > 0) await cancelOption.first().click();
await page.locator('.cf-reanalysis .cf-cancel-link').click();
await page.waitForFunction(() => Boolean(document.querySelector('.wb-main')), null, { timeout: 6000 });
await page.waitForTimeout(400);
const afterCancel = await page.evaluate(() => ({
  windowId: document.querySelector('.wb')?.getAttribute('data-window'),
  kpis: Array.from(document.querySelectorAll('.kpi-value')).map((node) => node.textContent?.trim() ?? ''),
  selected: document.querySelectorAll('.adopt-button[aria-pressed="true"]').length,
}));
console.log('cancel restore', { beforeCancel, afterCancel });
if (afterCancel.windowId !== beforeCancel.windowId || afterCancel.kpis.join('|') !== beforeCancel.kpis.join('|') || afterCancel.selected !== beforeCancel.selected) {
  failures.push('cancel did not restore the previous completed result and selection');
}
await page.locator('.wb-top-report').click();
await page.waitForFunction(() => Boolean(document.querySelector('.report-paper')), null, { timeout: 6000 });
await page.waitForTimeout(300);
const afterCancelReport = await page.evaluate(() => ({
  title: document.querySelector('.paper-title')?.textContent?.trim(),
  findings: document.querySelectorAll('.paper-finding').length,
  stale: Boolean(document.querySelector('.report-stale')),
}));
console.log('cancel report', afterCancelReport);
if (afterCancelReport.title !== manualTitle) failures.push('cancel overwrote the manually edited report title');
if (afterCancelReport.findings !== 1) failures.push('cancel changed the report findings');
if (afterCancelReport.stale) failures.push('cancel incorrectly marked manual wording as stale');

await context.close();
await browser.close();
console.log(failures.length ? failures : 'reanalysis checks passed');
if (failures.length) process.exitCode = 1;
