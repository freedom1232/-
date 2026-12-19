/* Corollary × SAVARRA — homepage motion & slat scenes.
   Ported from savarra/index.html; every scene is rebuilt on mount and torn down on unmount. */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { IMG, V } from './assets';
import { REDUCE, getVideo, hexRGBA, releaseVideos, slatCanvas, syncPlay, type SlatLayer } from './slat';

gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText);
gsap.config({ nullTargetWarn: false });

const CustomEaseNS = {
  InOut: CustomEase.create('svInOut', '0.76,0,0.24,1'),
  Out: CustomEase.create('svOut', '0.25,1,0.5,1'),
  In: CustomEase.create('svIn', '0.5,0,0.75,0'),
};
const durL = 1.2;
const stagger = 0.1;
const BP = 992;
const DESKTOP = () => window.innerWidth >= BP;

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
function lvl(bp: number, wp: number) {
  return { blackPoint: bp, whitePoint: wp };
}
/* design rect (1440x790) -> % of viewport canvas */
function D(x: number, y: number, w: number, h: number) {
  return { x: `${(x / 1440) * 100}%`, y: `${(y / 790) * 100}%`, width: `${(w / 1440) * 100}%`, height: `${(h / 790) * 100}%` };
}

type SlatHandle = { destroy(): void; redraw(): void; layers: SlatLayer[] };

export function mountSavarraHome(root: HTMLElement): () => void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as T | null;
  const byId = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector(`#${id}`) as T;
  const canvasById = (id: string) => root.querySelector(`#${id}`) as HTMLCanvasElement;

  const reduce = REDUCE;
  if (reduce) root.classList.add('is-reduce');

  let disposed = false;
  let ctx: gsap.Context | null = null;
  let lenis: Lenis | null = null;
  let ticker: ((time: number) => void) | null = null;
  const slats: SlatHandle[] = [];
  const cleanups: Array<() => void> = [];
  const splits: Array<{ revert: () => void }> = [];

  const addSlat = (handle: unknown) => {
    const h = handle as unknown as SlatHandle;
    slats.push(h);
    return h;
  };

  /* ---------- Lenis ---------- */
  function initLenis() {
    if (reduce) return;
    lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
      touchMultiplier: 2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    } as any);
    ticker = (time: number) => {
      lenis?.raf(time * 1000);
    };
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);
    lenis.on('scroll', ScrollTrigger.update);

    root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
      const onClick = (e: Event) => {
        const id = a.getAttribute('href') || '';
        /* route hashes (#/configure …) must fall through to the app router */
        if (!/^#[A-Za-z][\w-]*$/.test(id)) return;
        const target = root.querySelector<HTMLElement>(id) || document.getElementById(id.slice(1));
        if (!target) return;
        e.preventDefault();
        lenis?.scrollTo(target, { duration: 1.6 });
      };
      a.addEventListener('click', onClick);
      cleanups.push(() => a.removeEventListener('click', onClick));
    });
  }

  /* ---------- breakpoint reload (SAVARRA pattern) ---------- */
  let wasDesktop = DESKTOP();
  const onResize = () => {
    if (DESKTOP() !== wasDesktop) {
      wasDesktop = DESKTOP();
      window.location.reload();
    }
  };
  window.addEventListener('resize', onResize);
  cleanups.push(() => window.removeEventListener('resize', onResize));

  /* ============================================================
     initScrollVideo — hero background camera move (image sequence)
     ============================================================ */
  function initScrollVideo() {
    const canvas = canvasById('heroVideo');
    const plate = $<HTMLImageElement>('#heroPlate');
    if (!canvas || !plate) return;
    plate.src = IMG.plate;
    if (!DESKTOP() || reduce) return; // mobile & reduced motion keep the plate image

    const c2d = canvas.getContext('2d');
    if (!c2d) return;
    const ctx2d = c2d;
    const state = { f: 0 };
    let frames: Array<Blob | ImageBitmap | undefined> = [];
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    function sizeCanvas() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    }
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);
    cleanups.push(() => window.removeEventListener('resize', sizeCanvas));

    /* poster from plate: crop 40/2048 from top, 1152/2048 tall */
    function drawPoster(src: HTMLImageElement) {
      if (!src || !src.naturalWidth) return;
      const cw = canvas.width;
      const ch = canvas.height;
      const sw = src.naturalWidth;
      const sh = src.naturalHeight;
      const sy = sh * (40 / 2048);
      const sH = sh * (1152 / 2048);
      ctx2d.drawImage(src, 0, sy, sw, sH, 0, 0, cw, ch);
    }
    if (plate.complete && plate.naturalWidth) drawPoster(plate);
    else plate.addEventListener('load', () => drawPoster(plate), { once: true });

    function paintBitmap(bmp: CanvasImageSource, cw: number, ch: number) {
      ctx2d.clearRect(0, 0, cw, ch);
      ctx2d.drawImage(bmp, 0, 0, cw, ch);
    }
    function paintIndex(idx: number) {
      const b = frames[idx];
      if (!b) return;
      const cw = canvas.width;
      const ch = canvas.height;
      if (b instanceof Blob) {
        createImageBitmap(b)
          .then((bmp) => {
            frames[idx] = bmp;
            if (canvas.width === cw && canvas.height === ch) paintBitmap(bmp, cw, ch);
          })
          .catch(() => {});
        return;
      }
      paintBitmap(b, cw, ch);
    }
    gsap.to(state, {
      f: 119,
      snap: 'f',
      ease: 'none',
      scrollTrigger: { trigger: $('.hero-scroll-area'), start: 'top top', end: '75% bottom', scrub: 0.25 },
      onUpdate: () => paintIndex(Math.round(state.f)),
    });

    /* capture frames via requestVideoFrameCallback, store JPEG blobs */
    const v = getVideo(V.dolly, false);
    const el = v.el as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime?: number }) => void) => number;
    };
    const sess = { active: true };
    v.sessions.add(sess);
    el.play().catch(() => {});
    let lastIdx = -1;
    let timer: number | null = null;

    const grab = (time: number) => {
      const idx = Math.round((time || 0) * 24);
      if (idx >= 0 && idx < 120 && idx !== lastIdx && el.readyState >= 2) {
        lastIdx = idx;
        const c = document.createElement('canvas');
        c.width = 1280;
        c.height = 720;
        c.getContext('2d')?.drawImage(el, 0, 0, 1280, 720);
        c.toBlob((blob) => {
          if (blob) frames[idx] = blob;
        }, 'image/jpeg', 0.9);
        if (idx === 0) paintIndex(0);
      }
      return idx;
    };
    const finish = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      v.sessions.delete(sess);
      el.pause();
    };
    const onFrame = (_now: number, meta: { mediaTime?: number }) => {
      const idx = grab(meta.mediaTime || 0);
      if (idx < 119 && !el.ended && el.requestVideoFrameCallback) {
        el.requestVideoFrameCallback(onFrame);
      } else finish();
    };
    const beginCapture = () => {
      el.currentTime = 0;
      el.play()
        .then(() => {
          if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(onFrame);
          timer = window.setInterval(() => {
            const idx = grab(el.currentTime);
            if (idx >= 119 || el.ended) finish();
          }, 42);
        })
        .catch(() => {});
    };
    if (el.readyState >= 2) beginCapture();
    else el.addEventListener('loadeddata', beginCapture, { once: true });

    cleanups.push(() => {
      if (timer) clearInterval(timer);
      v.sessions.delete(sess);
      el.pause();
    });
  }

  /* ============================================================
     initHeroMotion — wordmark texture, load-ins, scroll motion
     ============================================================ */
  function buildWordmarkTexture() {
    const W = 2400;
    const H = 440;
    const tex = document.createElement('canvas');
    tex.width = W;
    tex.height = H;
    const g = tex.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    g.textBaseline = 'alphabetic';
    g.font = '700 300px Syncopate, Arial, sans-serif';
    const text = 'COROLLARY';
    const natural = g.measureText(text).width;
    const targetW = W * 0.98;
    const sx = targetW / natural;
    const sy = 1.08;
    g.save();
    g.translate(W * 0.01, 0);
    g.scale(sx, sy);
    g.fillText(text, 0, 352 / sy);
    g.restore();

    /* per-column brightness + drips */
    const cols = DESKTOP() ? 240 : 150;
    const data = g.getImageData(0, 0, W, H);
    const rand = lcg(7);
    const colW = W / cols;
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * colW);
      const x1 = Math.min(W, Math.floor((c + 1) * colW));
      const bright = 0.7 + rand() * 0.2;
      let top = -1;
      let bot = -1;
      for (let y = 0; y < H; y++) {
        let hit = false;
        for (let x = x0; x < x1; x++) {
          const i = (y * W + x) * 4;
          if (data.data[i] > 40) {
            hit = true;
            break;
          }
        }
        if (hit) {
          if (top < 0) top = y;
          bot = y;
        }
      }
      for (let y = 0; y < H; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * W + x) * 4;
          if (data.data[i] > 0) {
            const v = Math.min(255, data.data[i] * bright);
            data.data[i] = v;
            data.data[i + 1] = v;
            data.data[i + 2] = v;
          }
        }
      }
      if (top >= 0) {
        const dripW = Math.max(1, Math.round(colW * 0.34));
        const cx = Math.round((x0 + x1) / 2 - dripW / 2);
        const up = Math.round(rand() * rand() * 60);
        const dn = Math.round(rand() * rand() * 90);
        const gv = Math.round(255 * bright);
        for (let y = Math.max(0, top - up); y < top; y++) {
          for (let x = cx; x < cx + dripW; x++) {
            const i = (y * W + x) * 4;
            data.data[i] = gv;
            data.data[i + 1] = gv;
            data.data[i + 2] = gv;
            data.data[i + 3] = 255;
          }
        }
        for (let y = bot + 1; y < Math.min(H, bot + dn); y++) {
          for (let x = cx; x < cx + dripW; x++) {
            const i = (y * W + x) * 4;
            data.data[i] = gv;
            data.data[i + 1] = gv;
            data.data[i + 2] = gv;
            data.data[i + 3] = 255;
          }
        }
      }
    }
    g.putImageData(data, 0, 0);
    return { tex, cols };
  }

  function initHeroMotion() {
    const wordmarkCanvas = canvasById('wordmark');
    if (!wordmarkCanvas) return;
    const { tex, cols } = buildWordmarkTexture();
    const wm = addSlat(
      slatCanvas(
        wordmarkCanvas,
        [
          {
            type: 'canvas',
            el: tex,
            config: {
              xSquares: cols,
              ySquares: 60,
              blackPoint: 255,
              whitePoint: 255.5,
              bgOpacity: 0,
              fillColor: hexRGBA('#f0e2d4'),
            },
          },
        ],
        { bg: '#000000', fill: '#f0e2d4' },
      ),
    );

    const label = byId('heroLabel');
    const badge = byId('badge');
    const infoCols = root.querySelectorAll('.info-col');
    const navBits = root.querySelectorAll('.nav-l, .nav-logo, .nav-r');

    if (reduce) {
      wm.layers[0]!.config.whitePoint = 0;
      wm.redraw();
      return;
    }

    /* wordmark draw-in */
    gsap.to(wm.layers[0]!.config, { whitePoint: 0, duration: 1.6, delay: 0.35, ease: CustomEaseNS.Out });

    /* label word pop */
    if (label) {
      const words = (label.textContent || '').trim().split(/\s+/).filter(Boolean);
      label.textContent = '';
      words.forEach((w, i) => {
        const span = document.createElement('span');
        span.className = 'word';
        span.textContent = w;
        label.appendChild(span);
        if (i < words.length - 1) label.appendChild(document.createTextNode(' '));
      });
      const yWraps = [-150, 75, -75, 150];
      gsap.from(label.querySelectorAll('.word'), {
        scale: 0,
        opacity: 0,
        yPercent: (i: number) => yWraps[i % yWraps.length],
        duration: durL,
        delay: 0.25,
        stagger: { each: 0.025, from: 'random' },
        ease: CustomEaseNS.Out,
      });
    }

    gsap.from(navBits, { yPercent: 60, opacity: 0, duration: durL, delay: 0.3, stagger, ease: CustomEaseNS.Out });
    gsap.from(infoCols, { yPercent: 60, opacity: 0, duration: durL, delay: 0.3, stagger, ease: CustomEaseNS.Out });
    gsap.from(badge, { scale: 0, rotation: -25, opacity: 0, duration: durL, delay: 0.5, ease: CustomEaseNS.Out });

    /* scroll motion */
    const area = $('.hero-scroll-area');
    const heroW = $('.hero-w');
    const heroS = $('.hero-s');
    const wordmarkW = $('.wordmark-w');
    if (!area || !heroW || !heroS || !wordmarkW || !label) return;

    gsap.to([label, wordmarkW], {
      yPercent: DESKTOP() ? -100 : -60,
      scale: DESKTOP() ? 0.5 : 1,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: area, start: 'top top', end: '50% bottom', scrub: 0.25 },
    });
    gsap.to(heroW, {
      scale: DESKTOP() ? 0.3 : 0.55,
      ease: CustomEaseNS.Out,
      duration: 1,
      scrollTrigger: { trigger: area, start: '70% bottom', end: 'bottom bottom', scrub: 1 },
    });
    gsap.to(heroS, {
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: area, start: '70% bottom', end: '90% bottom', scrub: 1 },
    });
  }

  /* ============================================================
     initHeroTransition — zoom blur + vignette on the SAVARRA hero
     hand-over, light band wipe, and the four product-stage captions
     ============================================================ */
  function initHeroTransition() {
    const area = $<HTMLElement>('.hero-scroll-area');
    if (!area) return;
    if (reduce) return; // reduce mode hides the fx layer via CSS
    const desk = DESKTOP();
    const vig = $<HTMLElement>('.hero-vig');
    const wipe = $<HTMLElement>('.hero-wipe');
    const stages = $<HTMLElement>('#heroStages');
    const media = (desk ? [canvasById('heroVideo'), $<HTMLImageElement>('#heroPlate')] : [$<HTMLImageElement>('#heroPlate')]).filter(Boolean) as HTMLElement[];
    const stageEls = stages ? Array.from(stages.querySelectorAll<HTMLElement>('.hero-stage')) : [];
    const bars = stages ? Array.from(stages.querySelectorAll<HTMLElement>('.stage-bars em')) : [];

    /* 1. zoom blur + vignette: same scroll window as SAVARRA's hero zoom-out (70% bottom → bottom bottom) */
    const blur = { v: 0 };
    const applyBlur = () => {
      const value = blur.v;
      media.forEach((el) => {
        el.style.filter = value > 0.05 ? `blur(${value.toFixed(2)}px)` : '';
      });
    };
    const zoomCfg = { trigger: area, start: '70% bottom', end: 'bottom bottom', scrub: 1 };
    gsap.fromTo(blur, { v: 0 }, { v: desk ? 16 : 10, ease: 'power1.in', scrollTrigger: zoomCfg, onUpdate: applyBlur });
    if (vig) gsap.fromTo(vig, { opacity: 0 }, { opacity: 0.9, ease: 'power1.in', scrollTrigger: zoomCfg });

    /* 2. light band wipe: sweeps left → right while the hero hands over to the slat scenes */
    if (wipe) {
      gsap.fromTo(
        wipe,
        { xPercent: -260, skewX: -16 },
        { xPercent: 300, skewX: -16, ease: 'power1.inOut', scrollTrigger: zoomCfg },
      );
      gsap.fromTo(wipe, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: area, start: '70% bottom', end: '76% bottom', scrub: 0.5 } });
      gsap.to(wipe, { opacity: 0, ease: 'none', scrollTrigger: { trigger: area, start: '94% bottom', end: 'bottom bottom', scrub: 0.5 } });
    }

    /* 3. stage captions + 4-step progress bars, driven by scroll progress through the hero */
    if (stages && stageEls.length) {
      const total = stageEls.length;
      let active = -1;
      const activate = (idx: number, instant = false) => {
        if (idx === active) return;
        const prev = active;
        active = idx;
        stageEls.forEach((el, i) => {
          const kids = Array.from(el.children) as HTMLElement[];
          if (i === idx) {
            el.classList.add('on');
            gsap.killTweensOf(kids);
            if (instant) gsap.set(kids, { y: 0, opacity: 1 });
            else gsap.fromTo(kids, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, ease: CustomEaseNS.Out, overwrite: true });
          } else if (i === prev) {
            gsap.killTweensOf(kids);
            gsap.to(kids, {
              y: -18,
              opacity: 0,
              duration: 0.2,
              ease: 'power2.in',
              overwrite: true,
              onComplete: () => {
                if (active !== i) el.classList.remove('on');
              },
            });
          } else if (el.classList.contains('on')) {
            el.classList.remove('on');
          }
        });
      };
      activate(0, true);
      const firstKids = Array.from(stageEls[0]!.children) as HTMLElement[];
      gsap.fromTo(firstKids, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.09, delay: 0.7, ease: CustomEaseNS.Out });
      ScrollTrigger.create({
        trigger: area,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const p = self.progress;
          bars.forEach((bar, i) => {
            const f = Math.min(1, Math.max(0, p * total - i));
            bar.style.transform = `scaleX(${f.toFixed(3)})`;
          });
          /* the sand slat stage takes over the right side once the hero starts zooming out (70% bottom) */
          stages.classList.toggle('on-sand', p > 0.6);
          activate(Math.min(total - 1, Math.floor(p * total)));
        },
      });
      gsap.to(stages, { opacity: 0, ease: 'none', scrollTrigger: { trigger: area, start: '93% bottom', end: 'bottom bottom', scrub: 0.5 } });
    }

    cleanups.push(() => {
      media.forEach((el) => {
        el.style.filter = '';
      });
      bars.forEach((bar) => {
        bar.style.transform = '';
      });
      if (stages) gsap.killTweensOf([stages, ...stageEls.flatMap((el) => Array.from(el.children))]);
    });
  }

  /* ============================================================
     initScenes — intro overlays, prologue, band, finding scene
     ============================================================ */
  function initScenes() {
    const introOver = byId('introOver');
    const introBg = byId('introBg');
    const prologue = $('.prologue')!;
    const desk = DESKTOP();

    /* ---------- intro-over : sand bg, dark bars ---------- */
    const overLayers: SlatLayer[] = [
      { type: 'image', src: IMG.hills, cut: 0.003, config: Object.assign({ rect: { x: 0, y: '40%', width: '100%', height: '60%' } }, lvl(25, 200)) },
      { type: 'image', src: IMG.huts, config: Object.assign({ rect: { x: '56%', y: '66%', width: '14%', height: '12%' } }, lvl(25, 200)) },
    ];
    if (desk) {
      overLayers.push({
        type: 'image',
        src: IMG.acacia,
        config: Object.assign({ rect: { x: '70%', y: '42%', width: '43.5%', height: '52%' }, xSquares: 150, ySquares: 100 }, lvl(55, 175)),
      });
    }
    overLayers.push({
      type: 'video',
      src: V.herd,
      loop: true,
      config: Object.assign({ rect: { x: 0, y: '72%', width: '72%', height: '32%' }, xSquares: 200, ySquares: 150 }, lvl(15, 255)),
    });
    if (desk) {
      overLayers.push({
        type: 'image',
        src: IMG.cloud,
        config: Object.assign({ rect: { x: '5%', y: '25%', width: '65%', height: '45vw' }, gamma: 0.55 }, lvl(25, 255)),
      });
    }
    const overEgrets: SlatLayer = {
      type: 'video',
      src: V.egrets,
      loop: true,
      config: Object.assign({ rect: { x: '-33.33%', y: '30%', width: desk ? '33.33%' : '66.66%', height: '33.33vw' } }, lvl(255, 0)),
    };
    overLayers.push(overEgrets);
    addSlat(slatCanvas(canvasById('introOverCanvas'), overLayers, { bg: '#c09272', fill: '#29190c' }));

    /* ---------- intro-bg (desktop) : sand bg, dark bars ---------- */
    let bgLayers: SlatLayer[] | null = null;
    if (desk) {
      bgLayers = [
        { type: 'image', src: IMG.ridge, config: Object.assign({ rect: { x: 0, y: '45%', width: '100%', height: '60%' } }, lvl(0, 255)) },
        { type: 'image', src: IMG.cloud, flipX: true, config: Object.assign({ rect: { x: '30%', y: 0, width: '65%', height: '45vw' }, gamma: 0.55 }, lvl(25, 255)) },
        { type: 'video', src: V.egrets, loop: true, config: Object.assign({ rect: { x: '-33.33%', y: 0, width: '33.33%', height: '33.33vw' } }, lvl(255, 0)) },
      ];
      addSlat(slatCanvas(canvasById('introBgCanvas'), bgLayers, { bg: '#c09272', fill: '#29190c' }));
    }

    /* ---------- prologue : dark bg, cream bars ---------- */
    const pL = desk ? { x: '-8%', y: '8%', width: '36%', height: '90%' } : { x: '-22%', y: '52%', width: '70%', height: '48%' };
    const pR = desk ? { x: '62%', y: '40%', width: '24%', height: '58%' } : { x: '52%', y: '64%', width: '52%', height: '36%' };
    const pH = desk ? { x: '8%', y: '52%', width: '50%', height: '38%' } : { x: '-4%', y: '72%', width: '92%', height: '26%' };
    const proLayers: SlatLayer[] = [
      { type: 'video', src: V.grow, loop: false, config: Object.assign({ rect: pL, xSquares: 125, ySquares: 150 }, lvl(200, 25)) },
      { type: 'video', src: V.grow, loop: false, flipX: true, config: Object.assign({ rect: pR }, lvl(200, 25)) },
      { type: 'video', src: V.herd, loop: true, config: Object.assign({ rect: pH, xSquares: 200, ySquares: 120 }, lvl(200, 25)) },
    ];
    const pEgrets: SlatLayer = {
      type: 'video',
      src: V.egrets,
      loop: true,
      config: Object.assign(
        {
          rect: desk
            ? { x: '-20%', y: '39%', width: '20%', height: '20vw' }
            : { x: '-50%', y: '40%', width: '50%', height: '50vw' },
          xSquares: 140,
          ySquares: 140,
        },
        lvl(255, 0),
      ),
    };
    proLayers.push(pEgrets);
    addSlat(slatCanvas(canvasById('prologueCanvas'), proLayers, { bg: '#120c07', fill: '#f0e2d4' }));

    /* ---------- band strip texture (600x200, seed 11) ---------- */
    function buildBandTexture() {
      const W = 600;
      const H = 200;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d')!;
      const rand = lcg(11);
      for (let i = 0; i < W; i++) {
        const lift = 0.5 + 0.3 * Math.sin((i / W) * 2.2 * Math.PI + 1.3) + rand() * 0.12;
        const wy = 0.6 - lift * 0.4;
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, 'rgb(4,4,4)');
        grad.addColorStop(Math.min(0.999, Math.max(0.001, wy)), 'rgb(60,60,60)');
        grad.addColorStop(1, 'rgb(255,255,255)');
        g.fillStyle = grad;
        g.fillRect(i, 0, 1, H);
      }
      return c;
    }
    addSlat(
      slatCanvas(
        canvasById('bandCanvas'),
        [
          {
            type: 'canvas',
            el: buildBandTexture(),
            config: Object.assign({ rect: { x: 0, y: 0, width: '100%', height: '100%' }, xSquares: 150, ySquares: 40 }, lvl(255, 0)),
          },
        ],
        { bg: '#120c07', fill: '#edd9cf' },
      ),
    );

    /* ---------- finding scene : cream stage, umber bars ---------- */
    const findingLayers: SlatLayer[] = desk
      ? [
          { type: 'image', src: IMG.hills, config: Object.assign({ rect: { x: '0%', y: '66%', width: '100%', height: '34%' }, xSquares: 130, ySquares: 70 }, lvl(25, 200)) },
          { type: 'image', src: IMG.acacia, flipX: true, config: Object.assign({ rect: { x: '72%', y: '7%', width: '28%', height: '58%' }, gamma: 0.62, xSquares: 160, ySquares: 140 }, lvl(30, 235)) },
          { type: 'image', src: IMG.cloud, config: Object.assign({ rect: { x: '4%', y: '8%', width: '44%', height: '30%' }, gamma: 0.55, xSquares: 140, ySquares: 90 }, lvl(25, 255)) },
        ]
      : [
          { type: 'image', src: IMG.hills, config: Object.assign({ rect: { x: '0%', y: '74%', width: '100%', height: '26%' }, xSquares: 100, ySquares: 60 }, lvl(25, 200)) },
          { type: 'image', src: IMG.acacia, flipX: true, config: Object.assign({ rect: { x: '64%', y: '3%', width: '36%', height: '24%' }, gamma: 0.62, xSquares: 140, ySquares: 110 }, lvl(30, 235)) },
        ];
    addSlat(slatCanvas(canvasById('findingCanvas'), findingLayers, { bg: '#edd9cf', fill: '#29190c' }));
    if (!reduce) {
      const cloud = findingLayers.find((l) => l.src === IMG.cloud);
      if (cloud) {
        gsap.to(cloud.config.rect, { x: '-16%', duration: 42, ease: 'none', repeat: -1, yoyo: true });
      }
    }

    if (reduce) return; // final levels already set; no scrubs or loops

    /* ---------- intro-over scroll motion ---------- */
    const hills = overLayers[0]!.config;
    const huts = overLayers[1]!.config;
    gsap.to([hills, huts], {
      blackPoint: (i: number) => (i === 0 ? 45 : 75),
      whitePoint: (i: number) => (i === 0 ? 175 : 150),
      ease: 'none',
      scrollTrigger: { trigger: introOver, start: '50% bottom', end: 'bottom top', scrub: true },
    });
    if (desk) {
      const cloud = overLayers.find((l) => l.src === IMG.cloud);
      if (cloud) {
        gsap.to(cloud.config.rect, {
          x: '-30%',
          ease: 'none',
          scrollTrigger: { trigger: introOver, start: 'top bottom', end: 'bottom 50%', scrub: true },
        });
      }
    }
    startFlyLoop(overEgrets.config.rect, -33.33, 100, 5, 5, introOver);

    /* ---------- intro-bg scroll motion ---------- */
    if (desk && bgLayers) {
      const bgCloud = bgLayers[1]!;
      gsap.to(bgCloud.config.rect, {
        x: '60%',
        ease: 'none',
        scrollTrigger: { trigger: introBg, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      startFlyLoop(bgLayers[2]!.config.rect, -33.33, 100, 5, 5, introBg);
    }

    /* ---------- prologue egret flight ---------- */
    startFlyLoop(pEgrets.config.rect, desk ? -20 : -50, 100, 7, 2, prologue, 0);
  }

  /* on-screen egret flight loop; rect.x tweened as a percent string */
  function startFlyLoop(rect: Record<string, unknown>, fromPct: number, toPct: number, dur: number, repeatDelay: number, trigger: Element, startPct?: number) {
    const proxy = { p: startPct ?? fromPct };
    const apply = () => {
      rect.x = `${proxy.p}%`;
    };
    apply();
    const tw = gsap.to(proxy, { p: toPct, duration: dur, ease: 'none', repeat: -1, repeatDelay, onUpdate: apply });
    tw.pause();
    ScrollTrigger.create({
      trigger,
      start: 'top bottom',
      end: 'bottom top',
      onEnter: () => tw.play(),
      onEnterBack: () => tw.play(),
      onLeave: () => tw.pause(),
      onLeaveBack: () => tw.pause(),
    });
    return tw;
  }

  /* ============================================================
     initWhy — why section slat stage, title scale, six chapter cards
     ============================================================ */
  function initWhy() {
    const why = $<HTMLElement>('#why');
    const whyCanvas = canvasById('whyCanvas');
    if (!why || !whyCanvas) return;
    const desk = DESKTOP();
    const title = byId('whyTitle');
    const countEl = byId('tourCount');

    const zero = lvl(256, 255);
    const finalEgrets = lvl(200, 55);
    const finalTree = lvl(30, 235);
    const wLayers: SlatLayer[] = desk
      ? [
          { type: 'video', src: V.egrets, loop: true, config: Object.assign({ rect: D(58, 468, 350, 280), xSquares: 140, ySquares: 140 }, zero) },
          { type: 'image', src: IMG.acacia, flipX: true, config: Object.assign({ rect: D(1190, 6, 250, 560), gamma: 0.6, xSquares: 170, ySquares: 150 }, zero) },
          { type: 'image', src: IMG.acacia, config: Object.assign({ rect: D(8, 588, 210, 180), gamma: 0.6, xSquares: 170, ySquares: 150 }, zero) },
        ]
      : [
          { type: 'video', src: V.egrets, loop: true, config: Object.assign({ rect: { x: '52%', y: 0, width: '46%', height: '18%' }, xSquares: 140, ySquares: 140 }, zero) },
        ];
    const whySlat = addSlat(slatCanvas(whyCanvas, wLayers, { bg: '#edd9cf', fill: '#29190c' }));
    /* why bars on cream with transparent bg */
    wLayers.forEach((l) => {
      l.config.bgOpacity = 0;
    });

    const targetVals = [finalEgrets, finalTree, finalTree].slice(0, wLayers.length);
    const drawTargets = wLayers.map((l) => l.config);

    if (reduce) {
      drawTargets.forEach((cfg, i) => Object.assign(cfg, targetVals[i]));
      whySlat.redraw();
      return;
    }

    /* title scale 0 -> 1 */
    gsap.fromTo(
      title,
      { scale: 0 },
      {
        scale: 1,
        ease: CustomEaseNS.InOut,
        scrollTrigger: { trigger: why, start: 'top 70%', end: 'top -40%', scrub: true },
      },
    );

    /* draw-in the slat layers */
    gsap.to(drawTargets, {
      blackPoint: (i: number) => targetVals[i]!.blackPoint,
      whitePoint: (i: number) => targetVals[i]!.whitePoint,
      ease: 'none',
      scrollTrigger: { trigger: why, start: 'top 80%', end: 'top -60%', scrub: true },
    });

    /* egrets fly across the left column */
    startFlyLoop(wLayers[0]!.config.rect, desk ? 8 : 52, 100, 8, 2, why, 0);

    /* ---------- six chapter cards: scrubbed fly-in deck ---------- */
    const cards = gsap.utils.toArray<HTMLElement>('.sv-tour-card', why);
    const railBtns = gsap.utils.toArray<HTMLButtonElement>('.sv-tour-rail button', root);
    const n = cards.length;
    if (!desk || !n) return;

    const setActive = (index: number) => {
      railBtns.forEach((b, i) => b.classList.toggle('on', i === index));
      if (countEl) countEl.textContent = String(index + 1).padStart(2, '0');
    };

    gsap.set(cards, { opacity: 0, visibility: 'hidden' });
    const tl = gsap.timeline({
      defaults: { ease: CustomEaseNS.Out },
      scrollTrigger: { trigger: why, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
    });
    const total = n; // one timeline unit per chapter
    cards.forEach((card, i) => {
      const t0 = i;
      if (i === 0) {
        tl.set(card, { visibility: 'visible', xPercent: 0, rotation: 0, opacity: 1, yPercent: 0 }, 0);
      } else {
        tl.set(card, { visibility: 'visible' }, t0 - 0.22);
        tl.fromTo(
          card,
          { xPercent: 112, rotation: i % 2 ? -3.5 : 3.5, opacity: 0, yPercent: i % 2 ? 3 : -3 },
          { xPercent: 0, rotation: 0, opacity: 1, yPercent: 0, duration: 0.5 },
          t0 - 0.22,
        );
      }
      tl.call(() => setActive(i), [], t0 + (i === 0 ? 0.02 : 0.18));
      if (i < n - 1) {
        tl.to(card, { xPercent: -14, opacity: 0, rotation: i % 2 ? 2 : -2, duration: 0.32, ease: CustomEaseNS.In }, t0 + 1 - 0.3);
      }
    });
    tl.to({}, { duration: 0.7 }, n - 0.7);
    tl.call(() => setActive(n - 1), [], n - 0.5);

    /* rail: jump to a chapter */
    const jump = (index: number) => {
      const rect = why.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const range = why.offsetHeight - window.innerHeight;
      const frac = (index + 0.55) / total;
      const y = top + frac * range;
      if (lenis) lenis.scrollTo(y, { duration: 1.2 });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    };
    railBtns.forEach((btn, i) => {
      const onClick = () => jump(i);
      btn.addEventListener('click', onClick);
      cleanups.push(() => btn.removeEventListener('click', onClick));
    });
  }

  /* ============================================================
     initText — SplitText highlight, label word-pops
     ============================================================ */
  function wordPop(el: HTMLElement | null, trigger?: Element | null, start?: string) {
    if (!el) return;
    const original = el.innerHTML;
    const words = (el.textContent || '').trim().split(/\s+/).filter(Boolean);
    el.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = w;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    cleanups.push(() => {
      el.innerHTML = original;
    });
    if (reduce) return;
    const wraps = [-150, 75, -75, 150];
    gsap.from(el.querySelectorAll('.word'), {
      scale: 0,
      opacity: 0,
      yPercent: (i: number) => wraps[i % wraps.length],
      duration: durL,
      stagger: { each: 0.025, from: 'random' },
      ease: CustomEaseNS.Out,
      scrollTrigger: { trigger: trigger || el, start: start || 'top bottom' },
    });
  }

  function initText() {
    const pl = byId('prologueLabel');
    const wl = byId('whyLabel');
    wordPop(pl, pl, 'top bottom');
    wordPop(wl, wl, 'top 85%');

    const quote = byId('quote');
    if (!quote) return;
    try {
      const Split = SplitText as unknown as { create: (el: Element, vars: Record<string, unknown>) => { chars: Element[]; revert: () => void } };
      const split = Split.create(quote, { type: 'chars,words', charsClass: 'ch', smartWrap: true, aria: 'auto' });
      splits.push(split);
      /* CJK punctuation may not open a line: fold trailing punctuation into the preceding character box
         so the browser can never break between a character and its comma / full stop. */
      const CLOSERS = '，。、；：？！）》」』】…·,.;:?!%';
      const chars = split.chars as HTMLElement[];
      const prevCh = (el: HTMLElement, scope: HTMLElement): HTMLElement | null => {
        let node: HTMLElement = el;
        let sib: HTMLElement | null = node.previousElementSibling as HTMLElement | null;
        while (!sib) {
          const parent: HTMLElement | null = node.parentElement;
          if (!parent || parent === scope || parent.classList.contains('ch')) return null;
          node = parent;
          sib = node.previousElementSibling as HTMLElement | null;
        }
        if (sib.classList.contains('ch')) return sib;
        const inner = Array.from(sib.querySelectorAll<HTMLElement>('.ch'));
        return inner.length ? inner[inner.length - 1] : null;
      };
      for (const ch of chars) {
        const text = (ch.textContent || '').trim();
        if (!text || !Array.from(text).every((c) => CLOSERS.includes(c))) continue;
        if (!ch.classList.contains('ch')) continue;
        const host = prevCh(ch, quote);
        if (!host) continue;
        ch.classList.remove('ch');
        ch.classList.add('ch-p');
        host.appendChild(ch);
      }
      const targets = chars.filter((el) => el.classList.contains('ch'));
      if (reduce) {
        gsap.set(targets, { opacity: 1 });
        return;
      }
      gsap.fromTo(
        targets,
        { opacity: 0.1 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: CustomEaseNS.Out,
          scrollTrigger: { trigger: quote, start: 'top 75%', end: 'bottom 60%', scrub: true },
        },
      );
    } catch (error) {
      console.warn('SplitText unavailable, quote stays static', error);
    }
  }

  /* ============================================================
     initMagnetic — magnetic buttons (hover devices only)
     ============================================================ */
  function initMagnetic() {
    if (reduce) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const targets = [
      root.querySelector('.menu'),
      ...Array.from(root.querySelectorAll('.ghost-pill')),
      root.querySelector('.pill'),
      root.querySelector('#badge'),
    ].filter(Boolean) as HTMLElement[];
    const offs: Array<() => void> = [];
    targets.forEach((el) => {
      // GSAP perf: high-frequency pointer updates reuse one tween per property (quickTo)
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      const rotTo = gsap.quickTo(el, 'rotation', { duration: 0.6, ease: 'power3.out' });
      const onMove = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * 0.35);
        yTo(dy * 0.35);
        rotTo(dx * 0.04);
      };
      const onLeave = () => {
        xTo(0);
        yTo(0);
        rotTo(0);
      };
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
      offs.push(() => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
      });
    });
    cleanups.push(() => {
      offs.forEach((off) => off());
      gsap.killTweensOf(targets);
      gsap.set(targets, { clearProps: 'transform' });
    });
  }

  /* ============================================================
     initSound — icon toggle + ink state over the cream stage
     ============================================================ */
  function initSound() {
    const sound = byId('sound');
    const why = $<HTMLElement>('#why');
    if (!sound) return;
    const onClick = () => {
      const off = sound.classList.toggle('off');
      sound.setAttribute('aria-pressed', off ? 'false' : 'true');
    };
    sound.addEventListener('click', onClick);
    cleanups.push(() => sound.removeEventListener('click', onClick));
    if (why) {
      ScrollTrigger.create({
        trigger: why,
        start: 'top center',
        end: 'bottom top',
        onToggle: (self) => sound.classList.toggle('ink', self.isActive),
      });
    }
  }

  /* ---------- boot ---------- */
  initLenis();
  const loads = [
    document.fonts.load('700 100px Syncopate'),
    document.fonts.load('600 40px "Cormorant Garamond"'),
    document.fonts.load('20px "Krona One"'),
    document.fonts.load('600 40px "Noto Serif SC"', '明析每个结论'),
  ];
  Promise.all(loads)
    .catch(() => {})
    .then(() => {
      if (disposed) return;
      ctx = gsap.context(() => {
        initScrollVideo();
        initHeroMotion();
        initHeroTransition();
        initScenes();
        initWhy();
        initText();
        initMagnetic();
        initSound();
      });
      ScrollTrigger.refresh();
      root.dataset.ready = '1';
    });

  return () => {
    if (disposed) return;
    disposed = true;
    splits.forEach((split) => {
      try {
        split.revert();
      } catch {
        /* already detached */
      }
    });
    splits.length = 0;
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch {
        /* ignore teardown noise */
      }
    });
    cleanups.length = 0;
    try {
      ctx?.revert();
    } catch {
      /* ignore */
    }
    ctx = null;
    if (ticker) gsap.ticker.remove(ticker);
    ticker = null;
    try {
      lenis?.destroy();
    } catch {
      /* ignore */
    }
    lenis = null;
    slats.forEach((s) => {
      try {
        s.destroy();
      } catch {
        /* ignore */
      }
    });
    slats.length = 0;
    releaseVideos();
    document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-sticky');
    delete root.dataset.ready;
  };
}
