import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '..');
const fileUrl = pathToFileURL(path.join(root, 'dist', 'index.html')).href;
const outDir = path.join(root, 'src', 'assets', 'guide');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];

async function open(route, viewport = { width: 1440, height: 1000 }) {
  // Layout stays at the 1440 CSS grid; the bitmap is rendered at 0.85× so the
  // six guide images stay under ~60 KB each while staying legible at 2× display.
  const context = await browser.newContext({ viewport, locale: 'zh-CN', deviceScaleFactor: 0.72 });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`[pageerror] ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`[console] ${message.text()}`);
  });
  await page.goto(`${fileUrl}#${route}`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  return { context, page };
}

async function annotate(page, items) {
  const result = await page.evaluate((annotations) => {
    const existing = document.querySelector('.__guide-annotations');
    if (existing) existing.remove();
    const layer = document.createElement('div');
    layer.className = '__guide-annotations';
    layer.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;';
    for (const item of annotations) {
      const element = document.querySelector(item.selector);
      if (!element) continue;
      const rect = element.getBoundingClientRect();
      const badge = document.createElement('span');
      badge.textContent = String(item.number);
      badge.style.cssText = [
        'position:absolute',
        `left:${Math.max(8, rect.left - 10)}px`,
        `top:${Math.max(8, rect.top - 10)}px`,
        'display:grid',
        'place-items:center',
        'width:26px',
        'height:26px',
        'border-radius:50%',
        'background:var(--color-anchor-bg)',
        'color:var(--color-anchor-fg)',
        'font:700 12px/1 var(--font-family-ui)',
        'box-shadow:0 0 0 3px rgba(246,245,244,.9),0 4px 14px rgba(23,23,23,.28)',
      ].join(';');
      layer.appendChild(badge);
    }
    document.body.appendChild(layer);
    return annotations.length;
  }, items);
  return result;
}

async function removeAnnotations(page) {
  await page.evaluate(() => document.querySelector('.__guide-annotations')?.remove());
}

async function save(page, name, quality = 62) {
  await page.waitForTimeout(250);
  await page.screenshot({
    path: path.join(outDir, name),
    type: 'jpeg',
    quality,
    fullPage: false,
  });
  console.log('saved', name);
}

// Configurator: one annotated screenshot for each of the four choices.
{
  const { context, page } = await open('/configure');
  const configSteps = [
    {
      name: 'guide-config-window.jpg',
      annotations: [
        { number: 1, selector: '.cf-steps' },
        { number: 2, selector: '.cf-source' },
        { number: 2, selector: '.cf-options' },
        { number: 3, selector: '.cf-kpi' },
        { number: 4, selector: '.cf-next' },
      ],
    },
    {
      name: 'guide-config-skills.jpg',
      annotations: [
        { number: 1, selector: '.cf-steps' },
        { number: 2, selector: '.cf-options' },
        { number: 3, selector: '.cf-kpi' },
        { number: 4, selector: '.cf-next' },
      ],
    },
    {
      name: 'guide-config-evidence.jpg',
      annotations: [
        { number: 1, selector: '.cf-steps' },
        { number: 2, selector: '.cf-options' },
        { number: 3, selector: '.cf-kpi' },
        { number: 4, selector: '.cf-next' },
      ],
    },
    {
      name: 'guide-config-report.jpg',
      annotations: [
        { number: 1, selector: '.cf-steps' },
        { number: 2, selector: '.cf-options' },
        { number: 3, selector: '.cf-finish' },
        { number: 4, selector: '.cf-next' },
      ],
    },
  ];
  for (const [index, step] of configSteps.entries()) {
    await page.locator('.cf-step-tab').nth(index).click();
    await page.waitForTimeout(550);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await annotate(page, step.annotations);
    await save(page, step.name);
    await removeAnnotations(page);
  }
  await context.close();
}

// Workbench: show the guide, the first finding and the report controls together.
{
  const { context, page } = await open('/workbench', { width: 1440, height: 1100 });
  await annotate(page, [
    { number: 1, selector: '.wb-guide-note' },
    { number: 2, selector: '.insight' },
    { number: 3, selector: '.adopt-button' },
    { number: 4, selector: '.report-peek' },
    { number: 5, selector: '.wb-top-report' },
  ]);
  await save(page, 'guide-workbench.jpg', 54);
  await context.close();
}

// Report: show the guide, the toolbar, the paper and the way back.
{
  const { context, page } = await open('/report');
  await annotate(page, [
    { number: 1, selector: '.report-guide-note' },
    { number: 2, selector: '.report-toolbar' },
    { number: 3, selector: '.report-paper' },
    { number: 4, selector: '.report-back' },
  ]);
  await save(page, 'guide-report.jpg');
  await context.close();
}

await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
console.log('done');
