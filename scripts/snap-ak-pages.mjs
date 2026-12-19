import { chromium } from '@playwright/test';
const OUT = 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/shots';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
const routes = [['configure','#/configure'],['workbench','#/workbench'],['report','#/report'],['guide','#/guide'],['case','#/case-study']];
for (const [name, hash] of routes) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'load' });
  await p.waitForTimeout(8000);
  await p.screenshot({ path: `${OUT}/ak-page-${name}.png` });
  console.log(name, errs.length ? errs[0] : 'ok');
  await p.close();
}
for (const [name, hash] of [['configure','#/configure'],['workbench','#/workbench'],['report','#/report']]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'load' });
  await p.waitForTimeout(7000);
  await p.screenshot({ path: `${OUT}/ak-m-${name}.png` });
  console.log('m', name, await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  await p.close();
}
await b.close();
