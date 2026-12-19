import { chromium } from '@playwright/test';

const URL = process.env.HOME_URL || 'http://127.0.0.1:4173/index.html';
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const widths = [1440, 1366, 1280, 1200, 1180, 1100, 1024, 992, 768, 390];
for (const lang of ['zh', 'en']) {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, locale: lang === 'zh' ? 'zh-CN' : 'en-US' });
    const page = await ctx.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('.sv-home')?.dataset.ready === '1', null, { timeout: 25000 }).catch(() => {});
    if (lang === 'en') {
      await page.evaluate(() => { const b = [...document.querySelectorAll('.lang-sw button')].find((x) => /en/i.test(x.textContent || '')); b && b.click(); });
      await page.waitForFunction(() => document.querySelector('.sv-home')?.dataset.ready === '1' && document.documentElement.lang !== 'zh-CN', null, { timeout: 25000 }).catch(() => {});
    }
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
      const nav = q('.sv-home .nav');
      const nl = q('.sv-home .nav-l');
      const nr = q('.sv-home .nav-r');
      const items = [...document.querySelectorAll('.sv-home .nav-l > *, .sv-home .nav-r > *')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => ({ cls: el.className || el.tagName, ...box(el) }));
      let overlap = null;
      if (nl && nr && nl.getBoundingClientRect().right > nr.getBoundingClientRect().left + 1) overlap = Math.round(nl.getBoundingClientRect().right - nr.getBoundingClientRect().left);
      let sameLine = [];
      for (let i = 0; i < items.length - 1; i++) { if (items[i].r > items[i + 1].l + 1 && Math.abs(items[i].t - items[i + 1].t) < 20) sameLine.push(`${items[i].cls}|${items[i + 1].cls}`); }
      return { docW: document.documentElement.scrollWidth, vw: window.innerWidth, nl: box(nl), nr: box(nr), overlap, sameLine, items: items.map((i) => `${i.cls}:${i.l}-${i.r}`).join(' ') };
    });
    console.log(`[${lang}] ${w}px docW=${r.docW} vw=${r.vw} overlap=${r.overlap} sameLine=${r.sameLine.join(',') || '-'} :: ${r.items}`);
    await ctx.close();
  }
}
await browser.close();
