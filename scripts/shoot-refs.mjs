import { chromium } from '@playwright/test';
const OUT = 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/refs';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const sites = [
  ['endfield', 'https://endfield.hypergryph.com/', [0, 900, 1900]],
  ['hypergryph', 'https://www.hypergryph.com/', [0]],
  ['apple', 'https://www.apple.com.cn/', [0, 950]],
  ['tencent-game', 'https://game.qq.com/', [0]],
];
for (const [name, url, ys] of sites) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(45000);
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await p.waitForTimeout(6500);
    for (const y of ys) {
      await p.evaluate((v) => window.scrollTo(0, v), y);
      await p.waitForTimeout(1600);
      await p.screenshot({ path: `${OUT}/${name}-${y}.png` });
    }
    console.log(name, 'ok', await p.title());
  } catch (e) {
    console.log(name, 'ERR', String(e).slice(0, 160));
  }
  await p.close();
}
// Arknights official
{
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(45000);
  try {
    await p.goto('https://ak.hypergryph.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await p.waitForTimeout(6500);
    await p.screenshot({ path: `${OUT}/arknights-0.png` });
    console.log('arknights ok', await p.title());
  } catch (e) { console.log('arknights ERR', String(e).slice(0, 120)); }
  await p.close();
}
await b.close();
