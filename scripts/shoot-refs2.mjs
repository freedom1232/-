import { chromium } from '@playwright/test';
const OUT = 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/refs';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
// Endfield homepage lower sections
{
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(45000);
  await p.goto('https://endfield.hypergryph.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await p.waitForTimeout(6000);
  for (const y of [2750, 3650, 4550, 5450]) {
    await p.evaluate((v) => window.scrollTo(0, v), y);
    await p.waitForTimeout(1700);
    await p.screenshot({ path: `${OUT}/endfield-${y}.png` });
  }
  console.log('home lower ok');
  await p.close();
}
// Subpages: operator / video / news
for (const [name, url] of [['operator', 'https://endfield.hypergryph.com/operator'], ['video', 'https://endfield.hypergryph.com/video'], ['news', 'https://endfield.hypergryph.com/news']]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(45000);
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await p.waitForTimeout(6500);
    await p.screenshot({ path: `${OUT}/endfield-${name}.png` });
    await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo(0, 850));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/endfield-${name}-2.png` });
    console.log(name, 'ok');
  } catch (e) { console.log(name, 'ERR', String(e).slice(0, 100)); }
  await p.close();
}
// Endfield UI docs site
for (const [name, url] of [['efui-home', 'https://icaruszezen.github.io/endfield-ui/'], ['efui-docs', 'https://icaruszezen.github.io/endfield-ui/docs/']]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(25000);
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await p.waitForTimeout(5000);
    await p.screenshot({ path: `${OUT}/${name}.png` });
    console.log(name, 'ok', await p.title());
  } catch (e) { console.log(name, 'ERR', String(e).slice(0, 100)); }
  await p.close();
}
await b.close();
