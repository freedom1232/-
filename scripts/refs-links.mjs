import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'msedge', headless: true });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('https://endfield.hypergryph.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
await p.waitForTimeout(5000);
const links = await p.evaluate(() => Array.from(new Set(Array.from(document.querySelectorAll('a[href]')).map(a => a.href))).slice(0, 80));
console.log(links.join('\n'));
console.log('--- page height', await p.evaluate(() => document.body.scrollHeight));
await b.close();
