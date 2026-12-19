import { chromium } from '@playwright/test';
const OUT = 'C:/Users/free/WorkBuddy/2026-12-19-15-22-55/savarra/shots';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
const errs = [];
async function open(w, h, hash) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.setDefaultTimeout(120000);
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:4173/' + hash, { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  return p;
}
async function capture(w, h, from, to, tag) {
  const p = await open(w, h, from);
  await p.evaluate((h) => { location.hash = h; }, to);
  try {
    await p.waitForFunction(() => {
      const rt = window.__rt; const ov = document.querySelector('.rt-overlay.rt-exit');
      if (!rt || !ov || !rt.tl) return false;
      if (rt.tl.progress() > 0.1) { rt.tl.pause(); return true; }
      return false;
    }, { polling: 'raf', timeout: 60000 });
    await p.waitForTimeout(120);
    await p.screenshot({ path: `${OUT}/ak-${tag}-exit.png` });
    await p.evaluate(() => window.__rt.tl.play());
  } catch (e) { console.log(tag, 'exit capture missed'); }
  try {
    await p.waitForFunction(() => {
      const rt = window.__rt; const ov = document.querySelector('.rt-overlay.rt-enter');
      if (!rt || !ov || !rt.tl) return false;
      if (rt.tl.duration() < 0.85) return false;
      if (rt.tl.progress() > 0.22) { rt.tl.pause(); return true; }
      return false;
    }, { polling: 'raf', timeout: 60000 });
    await p.waitForTimeout(120);
    await p.screenshot({ path: `${OUT}/ak-${tag}-enter.png` });
    await p.evaluate(() => window.__rt.tl.play());
  } catch (e) { console.log(tag, 'enter capture missed'); }
  await p.waitForFunction(() => !document.querySelector('.rt-overlay') && getComputedStyle(document.getElementById('root')).visibility !== 'hidden', { timeout: 120000 });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `${OUT}/ak-${tag}-settled.png` });
  console.log(tag, 'settled route=', await p.evaluate(() => document.documentElement.dataset.route));
  await p.close();
}
await capture(1440, 900, '#/configure', '#/workbench', 'tr-configure-workbench');
await capture(1440, 900, '#/report', '#/configure', 'tr-report-configure');
await b.close();
