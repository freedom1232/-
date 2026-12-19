/* Corollary × AK experience layer
   - Ambient cinematic backdrop (embers, slat field, light sweep)
   - Route transition: real-content vertical slat strips exit up/down, next page enters from both sides
   - GSAP page choreography + scroll hand-offs
*/

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Route } from '../lib/useHashRoute';

gsap.registerPlugin(ScrollTrigger);
gsap.config({ nullTargetWarn: false });

const REDUCE = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
let backdropPaused = false;
export function pauseBackdrop(v: boolean) {
  backdropPaused = v;
}

/* Ambient backdrop                                                    */
/* ------------------------------------------------------------------ */

export function initBackdrop(canvas: HTMLCanvasElement): () => void {
  const ctx0 = canvas.getContext('2d');
  if (!ctx0) return () => {};
  const ctx: CanvasRenderingContext2D = ctx0;
  let raf = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let running = true;
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let last = performance.now();

  const embers = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 0.6180339) % 1,
    y: (i * 0.381966) % 1,
    s: 0.6 + ((i * 13) % 7) * 0.28,
    speed: 0.012 + ((i * 7) % 5) * 0.006,
    drift: (i % 2 ? 1 : -1) * (0.01 + ((i * 3) % 4) * 0.006),
    phase: i * 1.7,
  }));

  const sprite = document.createElement('canvas');
  sprite.width = 96;
  sprite.height = 96;
  {
    const sc = sprite.getContext('2d');
    if (sc) {
      const sg = sc.createRadialGradient(48, 48, 0, 48, 48, 48);
      sg.addColorStop(0, 'rgba(255,190,130,1)');
      sg.addColorStop(0.22, 'rgba(255,120,56,0.85)');
      sg.addColorStop(0.55, 'rgba(255,90,31,0.25)');
      sg.addColorStop(1, 'rgba(255,90,31,0)');
      sc.fillStyle = sg;
      sc.fillRect(0, 0, 96, 96);
    }
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const onPointer = (e: PointerEvent) => {
    pointer.tx = e.clientX / Math.max(1, window.innerWidth);
    pointer.ty = e.clientY / Math.max(1, window.innerHeight);
  };
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    document.documentElement.style.setProperty('--xp-progress', p.toFixed(4));
  };
  const onVisibility = () => {
    running = !document.hidden;
    if (running) {
      last = performance.now();
      raf = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(raf);
    }
  };

  function draw(now: number) {
    if (!running) return;
    if (backdropPaused) {
      last = now;
      raf = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(48, now - last) / 16.67;
    last = now;
    const t = now / 1000;

    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;

    ctx.clearRect(0, 0, w, h);

    // Deep base
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#070504');
    base.addColorStop(0.55, '#0a0706');
    base.addColorStop(1, '#050403');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Slow aurora pools (ember / oxblood)
    const gx = w * (0.72 + Math.sin(t * 0.11) * 0.06) + (pointer.x - 0.5) * w * 0.05;
    const gy = h * (0.16 + Math.cos(t * 0.09) * 0.05) + (pointer.y - 0.5) * h * 0.04;
    const aurora = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.55);
    aurora.addColorStop(0, 'rgba(255, 86, 28, 0.26)');
    aurora.addColorStop(0.32, 'rgba(180, 42, 10, 0.12)');
    aurora.addColorStop(0.68, 'rgba(60, 14, 6, 0.04)');
    aurora.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h);

    const gx2 = w * (0.12 + Math.cos(t * 0.08) * 0.05);
    const gy2 = h * (0.82 + Math.sin(t * 0.1) * 0.04);
    const pool2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, Math.max(w, h) * 0.5);
    pool2.addColorStop(0, 'rgba(255, 190, 110, 0.1)');
    pool2.addColorStop(0.45, 'rgba(120, 60, 20, 0.05)');
    pool2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool2;
    ctx.fillRect(0, 0, w, h);

    // Diagonal scan haze
    const sweep = ((t * 0.045) % 1) * (w + h) - h * 0.5;
    ctx.save();
    ctx.translate(sweep, 0);
    ctx.rotate(-0.42);
    const band = ctx.createLinearGradient(0, 0, 160, 0);
    band.addColorStop(0, 'rgba(255, 110, 40, 0)');
    band.addColorStop(0.5, 'rgba(255, 110, 40, 0.035)');
    band.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, -h, 160, h * 3);
    ctx.restore();

    // Slat field rising from the bottom edge
    const cols = w < 720 ? 22 : 38;
    const gap = w / cols;
    const baseY = h + 6;
    for (let i = 0; i < cols; i++) {
      const wave = Math.sin(t * 0.9 + i * 0.55) * 0.5 + 0.5;
      const wave2 = Math.sin(t * 1.7 + i * 0.21 + 1.4) * 0.5 + 0.5;
      const tall = (0.1 + wave * 0.24 + wave2 * 0.1) * h * (0.55 + (i % 5) * 0.03);
      const x = i * gap + gap * 0.16;
      const bw = gap * 0.64;
      const bright = i % 7 === 0 || i % 11 === 0;
      const g = ctx.createLinearGradient(0, baseY - tall, 0, baseY);
      if (bright) {
        g.addColorStop(0, 'rgba(255, 92, 36, 0)');
        g.addColorStop(0.35, 'rgba(255, 92, 36, 0.42)');
        g.addColorStop(1, 'rgba(255, 92, 36, 0.72)');
      } else {
        g.addColorStop(0, 'rgba(242, 232, 219, 0)');
        g.addColorStop(0.4, 'rgba(242, 232, 219, 0.07)');
        g.addColorStop(1, 'rgba(242, 232, 219, 0.2)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, baseY - tall, bw, tall);
    }

    // Floating embers
    for (const p of embers) {
      p.y -= p.speed * 0.0042 * dt;
      p.x += (p.drift * 0.0022 + Math.sin(t * 0.6 + p.phase) * 0.0006) * dt;
      if (p.y < -0.04) {
        p.y = 1.04;
        p.x = (p.x + 0.37) % 1;
      }
      if (p.x < -0.04) p.x = 1.04;
      if (p.x > 1.04) p.x = -0.04;
      const px = (p.x + (pointer.x - 0.5) * 0.02 * p.s) * w;
      const py = p.y * h;
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.5 + p.phase));
      const r = p.s * 10;
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
    }

    ctx.globalAlpha = 1;

    // Thin scan line drifting downward
    const scanY = ((t * 42) % (h + 200)) - 100;
    const scan = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
    scan.addColorStop(0, 'rgba(255, 255, 255, 0)');
    scan.addColorStop(0.5, 'rgba(255, 180, 130, 0.035)');
    scan.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = scan;
    ctx.fillRect(0, scanY - 40, w, 80);

    raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  onScroll();
  raf = requestAnimationFrame(draw);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/* ------------------------------------------------------------------ */
/* Route transition — real content sliced into vertical slat strips    */
/* ------------------------------------------------------------------ */

type TransitionState = {
  tl: gsap.core.Timeline;
  overlay: HTMLElement | null;
  token: number;
};

let active: TransitionState | null = null;
let tokenSeq = 0;

function htmlEl() {
  return document.documentElement;
}

function hardReset() {
  if (active) {
    active.tl.pause();
    if (active.overlay) gsap.killTweensOf(active.overlay.querySelectorAll('.rt-strip'));
    active.overlay?.remove();
    active = null;
  }
  document.querySelectorAll('.rt-overlay').forEach((n) => n.remove());
  const root = document.getElementById('root');
  if (root) {
    root.style.removeProperty('visibility');
    root.style.removeProperty('opacity');
  }
  htmlEl().classList.remove('rt-locked');
}


function snapshotCanvas(cvs: HTMLCanvasElement, maxW: number): string {
  const sw = cvs.width || Math.max(1, cvs.clientWidth);
  const sh = cvs.height || Math.max(1, cvs.clientHeight);
  const scale = Math.min(1, maxW / Math.max(1, sw));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * scale));
  c.height = Math.max(1, Math.round(sh * scale));
  const c2 = c.getContext('2d');
  if (!c2) return '';
  c2.fillStyle = '#0b0806';
  c2.fillRect(0, 0, c.width, c.height);
  try {
    c2.drawImage(cvs, 0, 0, c.width, c.height);
  } catch {
    return '';
  }
  try {
    return c.toDataURL('image/jpeg', 0.74);
  } catch {
    return '';
  }
}

function copyMedia(originalRoot: HTMLElement, cloneRoot: HTMLElement) {
  const origMedia = originalRoot.querySelectorAll<HTMLElement>('canvas, video');
  const cloneMedia = cloneRoot.querySelectorAll<HTMLElement>('canvas, video');
  const n = Math.min(origMedia.length, cloneMedia.length);
  for (let i = 0; i < n; i++) {
    const src = origMedia[i];
    const dst = cloneMedia[i];
    try {
      if (src.tagName === 'VIDEO') {
        const video = src as HTMLVideoElement;
        const sw = video.videoWidth || src.clientWidth;
        const sh = video.videoHeight || src.clientHeight;
        if (!sw || !sh) continue;
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const c2 = c.getContext('2d');
        let url = '';
        if (c2) {
          c2.drawImage(video, 0, 0, sw, sh);
          url = snapshotCanvas(c, 720);
        }
        if (url) {
          const cs = getComputedStyle(src);
          const r = src.getBoundingClientRect();
          const img = document.createElement('img');
          img.className = dst.className;
          img.alt = '';
          img.src = url;
          img.style.cssText = `position:${cs.position === 'static' ? 'absolute' : cs.position};left:0;top:0;width:${r.width}px;height:${r.height}px;object-fit:${cs.objectFit};border-radius:${cs.borderRadius};pointer-events:none;`;
          dst.replaceWith(img);
        } else {
          dst.remove();
        }
      } else {
        const cvs = src as HTMLCanvasElement;
        const cs = getComputedStyle(src);
        const r = src.getBoundingClientRect();
        const url = snapshotCanvas(cvs, 720);
        if (url && url.length > 2048) {
          const img = document.createElement('img');
          img.className = dst.className;
          img.alt = '';
          img.src = url;
          img.style.cssText = `position:${cs.position === 'static' ? 'absolute' : cs.position};left:${cs.left};top:${cs.top};width:${r.width}px;height:${r.height}px;object-fit:${cs.objectFit};border-radius:${cs.borderRadius};pointer-events:none;`;
          dst.replaceWith(img);
        } else {
          const c = document.createElement('canvas');
          c.className = dst.className;
          c.width = cvs.width || Math.max(1, src.clientWidth);
          c.height = cvs.height || Math.max(1, src.clientHeight);
          if (cs.position !== 'static') {
            c.style.position = cs.position;
            c.style.left = cs.left;
            c.style.top = cs.top;
          }
          c.style.width = `${src.clientWidth}px`;
          c.style.height = `${src.clientHeight}px`;
          const c2 = c.getContext('2d');
          if (c2) {
            c2.fillStyle = '#0d0907';
            c2.fillRect(0, 0, c.width, c.height);
          }
          dst.replaceWith(c);
        }
      }
    } catch {
      /* keep cloned node when snapshotting fails */
    }
  }
}

function buildOverlay(
  root: HTMLElement,
  mode: 'exit' | 'enter',
): { el: HTMLElement; strips: HTMLElement[]; dirs: number[] } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scrollY = window.scrollY;
  const cols = vw < 640 ? 7 : vw < 1024 ? 10 : 12;
  const colW = vw / cols;
  const isHome = !!root.querySelector('.sv-home');

  const overlay = document.createElement('div');
  overlay.className = `rt-overlay rt-${mode}`;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.background = isHome ? '#120c07' : 'radial-gradient(ellipse 60% 55% at 78% 6%, rgba(255,90,31,.22), transparent 64%), linear-gradient(180deg,#0b0806,#060504)';

  const strips: HTMLElement[] = [];
  const dirs: number[] = [];

  for (let i = 0; i < cols; i++) {
    const strip = document.createElement('div');
    strip.className = 'rt-strip';
    strip.style.left = `${i * colW}px`;
    strip.style.width = `${colW + 1}px`;

    const inner = document.createElement('div');
    inner.className = 'rt-slice';
    inner.style.width = `${vw}px`;
    inner.style.height = `${vh}px`;
    inner.style.transform = `translate3d(${-i * colW}px,0,0)`;

    const clone = root.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.style.removeProperty('visibility');
    clone.style.removeProperty('opacity');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a, button, input, textarea, select').forEach((n) => {
      n.setAttribute('tabindex', '-1');
    });
    clone.style.cssText += `;position:absolute;left:0;top:${-scrollY}px;width:${vw}px;min-height:${vh}px;height:auto;margin:0;pointer-events:none;`;
    copyMedia(root, clone);

    inner.appendChild(clone);
    strip.appendChild(inner);
    overlay.appendChild(strip);
    strips.push(strip);

    // Deterministic pseudo-random up/down directions with a wave bias
    const seed = (i * 73 + (mode === 'exit' ? 17 : 41)) % 100;
    const dir = seed < 50 ? -1 : 1;
    dirs.push(dir);
  }

  return { el: overlay, strips, dirs };
}

export function transitionTo(nextRoute: Route, commit: () => void) {
  if (typeof window === 'undefined') {
    commit();
    return;
  }
  hardReset();
  const root = document.getElementById('root');
  if (!root) {
    commit();
    return;
  }

  pauseBackdrop(true);
  if (REDUCE()) {
    commit();
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => runPageMotion(nextRoute));
    });
    return;
  }

  const token = ++tokenSeq;
  pauseBackdrop(true);
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const exitSnap = buildOverlay(root, 'exit');
  document.body.appendChild(exitSnap.el);
  root.style.visibility = 'hidden';
  htmlEl().classList.add('rt-locked');
  window.scrollTo(0, window.scrollY);

  const state: TransitionState = {
    token,
    overlay: exitSnap.el,
    tl: gsap.timeline(),
  };
  active = state;

  // Exit: each slat launches up or down, staggered left → right
  state.tl.to(exitSnap.strips, {
    y: (i: number) => exitSnap.dirs[i] * (vh + 140),
    duration: 0.5,
    ease: 'power3.inOut',
    stagger: { each: 0.018, from: 'start' },
  });

  state.tl.call(() => {
    if (token !== tokenSeq) return;
    exitSnap.el.remove();
    commit();

    // Let React commit + layout the new route
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (token !== tokenSeq) return;
        const nextRoot = document.getElementById('root');
        if (!nextRoot) {
          htmlEl().classList.remove('rt-locked');
          return;
        }
        nextRoot.scrollTop = 0;
        nextRoot.style.removeProperty('visibility');
        const enterSnap = buildOverlay(nextRoot, 'enter');
        nextRoot.style.visibility = 'hidden';
        document.body.appendChild(enterSnap.el);
        state.overlay = enterSnap.el;

        gsap.set(enterSnap.strips, {
          y: (i: number) => enterSnap.dirs[i] * (vh + 160),
        });

        state.tl = gsap.timeline({
          onComplete: () => {
            if (token !== tokenSeq) return;
            enterSnap.el.remove();
            nextRoot.style.visibility = '';
            htmlEl().classList.remove('rt-locked');
            active = null;
            pauseBackdrop(false);
            runPageMotion(nextRoute);
          },
        });
        state.tl.to(enterSnap.strips, {
          y: 0,
          duration: 0.72,
          ease: 'expo.out',
          stagger: { each: 0.022, from: 'start' },
        });
        state.tl.to(
          enterSnap.el,
          {
            backgroundColor: 'rgba(6,5,4,0)',
            duration: 0.3,
            ease: 'power1.out',
            onComplete: () => {
              enterSnap.el.style.background = 'transparent';
            },
          },
          '-=0.25',
        );
      });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Page motion (GSAP) + scroll hand-offs                               */
/* ------------------------------------------------------------------ */

type PageMotionSpec = {
  scope: string;
  intro: string[];
  reveal: string[];
};

const MOTION: Record<Exclude<Route, 'home'>, PageMotionSpec> = {
  configure: {
    scope: '.cf',
    intro: ['.cf-top', '.cf-steps', '.cf-panel', '.cf-stage', '.cf-kpi'],
    reveal: [],
  },
  report: {
    scope: '.report-page',
    intro: ['.report-topbar', '.report-toolbar', '.report-stale', '.report-guide-note', '.report-stage'],
    reveal: ['.paper-finding', '.paper-closing', '.paper-next'],
  },
  workbench: {
    scope: '.wb',
    intro: ['.wb-top', '.wb-rail', '.wb-main', '.wb-side'],
    reveal: ['.kpi', '.insights > *', '.report-peek'],
  },
  guide: {
    scope: '.guide-page',
    intro: ['.guide-top', '.guide-intro', '.guide-flow'],
    reveal: ['.guide-step', '.guide-glossary', '.guide-end'],
  },
  'case-study': {
    scope: '.guide-page',
    intro: ['.guide-top', '.guide-intro', '.case-quick'],
    reveal: ['.case-section', '.case-grid'],
  },
};

let motionCtx: gsap.Context | null = null;

export function stopPageMotion() {
  if (motionCtx) {
    motionCtx.revert();
    motionCtx = null;
  }
}

export function runPageMotion(route: Route) {
  stopPageMotion();
  if (route === 'home' || REDUCE()) return;
  const spec = MOTION[route];
  if (!spec) return;
  const scope = document.querySelector<HTMLElement>(spec.scope);
  if (!scope) return;

  motionCtx = gsap.context(() => {
    const introTargets = spec.intro
      .map((sel) => scope.querySelector<HTMLElement>(sel))
      .filter((el): el is HTMLElement => !!el);

    if (introTargets.length) {
      gsap.from(introTargets, {
        y: 44,
        autoAlpha: 0,
        duration: 0.85,
        ease: 'expo.out',
        stagger: 0.075,
        delay: 0.06,
        clearProps: 'transform,opacity,visibility',
      });
    }

    const reduceOverlap = new Set<HTMLElement>(introTargets);
    const revealTargets: HTMLElement[] = [];
    spec.reveal.forEach((sel) => {
      scope.querySelectorAll<HTMLElement>(sel).forEach((el) => {
        if (!reduceOverlap.has(el)) revealTargets.push(el);
      });
    });
    revealTargets.forEach((el) => {
      gsap.fromTo(
        el,
        { y: 52, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.82,
          ease: 'expo.out',
          clearProps: 'transform,opacity,visibility',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        },
      );
    });

    // Section hand-off hairline that draws itself as it enters
    const handoffSelector = spec.reveal.join(',');
    const handoffTargets = handoffSelector ? Array.from(scope.querySelectorAll<HTMLElement>(handoffSelector)) : [];
    handoffTargets.forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(0 0 14% 0)' },
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.9,
          ease: 'expo.out',
          clearProps: 'clipPath',
          scrollTrigger: { trigger: el, start: 'top 94%', once: true },
        },
      );
    });

    ScrollTrigger.refresh();
  }, scope);
}

/* Called when returning to home so leftover ScrollTriggers are cleared */
export function cleanupExperience() {
  stopPageMotion();
  hardReset();
}
