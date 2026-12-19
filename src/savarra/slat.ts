/* SAVARRA — WebGL slat renderer (ported from savarra/index.html).
   Photos & videos are redrawn as rows of vertical lines whose width follows brightness. */

const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec4 uRect;
uniform vec2 uTexel;
uniform vec2 uGrid;
uniform vec2 uFlip;
uniform float uCut;
uniform float uGamma;
uniform float uBlackPoint;
uniform float uWhitePoint;
uniform float uThreshold;
uniform float uMinW;
uniform float uMaxW;
uniform vec4 uBg;
uniform vec4 uFill;
uniform float uBgOpacity;
uniform float uFillOpacity;
uniform float uFade;

bool testTex(vec2 uv){
  vec4 t = texture2D(uTex, uv);
  if(t.a < 0.01) return false;
  if(t.r < uCut && t.g < uCut && t.b < uCut) return false;
  return true;
}
void main(){
  vec2 p = gl_FragCoord.xy;
  vec4 r = uRect;
  if(p.x < r.x || p.x >= r.x + r.z || p.y < r.y || p.y >= r.y + r.w) discard;
  vec2 lc = vec2((p.x - r.x) / r.z, (p.y - r.y) / r.w);
  vec2 grid = uGrid;
  vec2 ci = floor(lc * grid);
  vec2 cc0 = (ci + 0.5) / grid;
  vec2 uv = cc0;
  if(uFlip.x > 0.5) uv.x = 1.0 - uv.x;
  if(uFlip.y > 0.5) uv.y = 1.0 - uv.y;
  if(!testTex(uv)) discard;
  for(int dx=-1; dx<=1; dx++){
    for(int dy=-1; dy<=1; dy++){
      if(dx==0 && dy==0) continue;
      if(!testTex(uv + vec2(float(dx), float(dy)) * uTexel)) discard;
    }
  }
  vec4 t = texture2D(uTex, uv);
  vec3 rgb = t.rgb;
  if(uGamma != 1.0) rgb = pow(rgb, vec3(uGamma));
  rgb = clamp((rgb * 255.0 - uBlackPoint) / (uWhitePoint - uBlackPoint), 0.0, 1.0);
  float br = (rgb.r + rgb.g + rgb.b) / 3.0 * t.a;
  if(uFade > 0.0) br = mix(br, 1.0, 1.0 - smoothstep(0.0, uFade, lc.y));
  if(br > uThreshold / 255.0){
    if(uBgOpacity <= 0.0) discard;
    gl_FragColor = vec4(uBg.rgb, uBg.a * uBgOpacity);
    return;
  }
  float lw = (1.0 - br) * (uMaxW - uMinW) + uMinW;
  float cellLocalX = fract(lc.x * grid.x);
  if(abs(cellLocalX - 0.5) < lw / 2.0){
    gl_FragColor = vec4(uFill.rgb, uFill.a * uFillOpacity);
  } else {
    if(uBgOpacity <= 0.0) discard;
    gl_FragColor = vec4(uBg.rgb, uBg.a * uBgOpacity);
  }
}
`;

export const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- shared video pool (one element per URL, ref-counted) ---------- */
type PoolEntry = {
  el: HTMLVideoElement;
  sessions: Set<{ active: boolean }>;
  loop: boolean;
  ready: boolean;
  ended: boolean;
};
const videoPool = new Map<string, PoolEntry>();

export function getVideo(url: string, loop: boolean): PoolEntry {
  let v = videoPool.get(url);
  if (!v) {
    const el = document.createElement('video');
    el.crossOrigin = 'anonymous';
    el.muted = true;
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    el.preload = 'auto';
    el.loop = !!loop;
    el.src = url;
    const entry: PoolEntry = { el, sessions: new Set(), loop: !!loop, ready: false, ended: false };
    el.addEventListener('loadeddata', () => {
      entry.ready = true;
      syncPlay(entry);
    });
    el.addEventListener('canplay', () => {
      entry.ready = true;
    });
    el.addEventListener('ended', () => {
      entry.ended = true;
      syncPlay(entry);
    });
    videoPool.set(url, entry);
    v = entry;
  }
  return v;
}

export function syncPlay(v: PoolEntry) {
  const anyActive = Array.from(v.sessions).some((s) => s.active);
  if (v.loop) {
    if (anyActive) v.el.play().catch(() => {});
    else v.el.pause();
  } else {
    if (anyActive && !v.ended) v.el.play().catch(() => {});
    else v.el.pause();
  }
}

/* drop idle pooled videos (called when the homepage unmounts) */
export function releaseVideos() {
  Array.from(videoPool.keys()).forEach((key) => {
    const v = videoPool.get(key);
    if (v && v.sessions.size === 0) {
      v.el.pause();
      v.el.removeAttribute('src');
      v.el.load();
      videoPool.delete(key);
    }
  });
}

/* ---------- helpers ---------- */
export type RGBA = [number, number, number, number];

export function hexRGBA(hex: string | number[] | undefined, a?: number): RGBA {
  if (Array.isArray(hex)) return hex as RGBA;
  const h = String(hex ?? '#000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a == null ? 1 : a];
}

function parseCell(v: unknown): number {
  if (typeof v === 'number') return v;
  const f = parseFloat(String(v));
  return isNaN(f) ? 0 : f / 100;
}

/* primary = the axis this field lives on (x/width -> cssW, y/height -> cssH);
   vw/vh are always relative to the canvas CSS width/height respectively. */
function parseRectVal(v: unknown, primary: number, cssW: number, cssH: number): number {
  if (typeof v === 'number') return v;
  if (v == null) return 0;
  const s = String(v).trim();
  if (s.endsWith('%')) return (parseFloat(s) / 100) * primary;
  if (s.endsWith('vw')) return (parseFloat(s) / 100) * cssW;
  if (s.endsWith('vh')) return (parseFloat(s) / 100) * cssH;
  const f = parseFloat(s);
  return isNaN(f) ? 0 : f;
}

/* repeated-halving downscale to (xSquares*3)x(ySquares*3), black background */
export function downscale(src: any, tw: number, th: number, uv?: number[]): HTMLCanvasElement | null {
  const sw: number = src.videoWidth || src.naturalWidth || src.width;
  const sh: number = src.videoHeight || src.naturalHeight || src.height;
  if (!sw || !sh) return null;
  const u0 = uv ? uv[0] : 0;
  const v0 = uv ? uv[1] : 0;
  const u1 = uv ? uv[2] : 1;
  const v1 = uv ? uv[3] : 1;
  const sx = u0 * sw;
  const sy = v0 * sh;
  const sW = (u1 - u0) * sw;
  const sH = (v1 - v0) * sh;
  let cw = Math.max(1, Math.round(sW));
  let ch = Math.max(1, Math.round(sH));
  let tmp = document.createElement('canvas');
  tmp.width = cw;
  tmp.height = ch;
  let ctx = tmp.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cw, ch);
  try {
    ctx.drawImage(src, sx, sy, sW, sH, 0, 0, cw, ch);
  } catch {
    return null;
  }
  while (cw > tw * 2 && ch > th * 2) {
    const nw = Math.max(tw, Math.floor(cw / 2));
    const nh = Math.max(th, Math.floor(ch / 2));
    const n = document.createElement('canvas');
    n.width = nw;
    n.height = nh;
    const nc = n.getContext('2d')!;
    nc.imageSmoothingEnabled = true;
    nc.imageSmoothingQuality = 'high';
    nc.drawImage(tmp, 0, 0, cw, ch, 0, 0, nw, nh);
    tmp = n;
    ctx = nc;
    cw = nw;
    ch = nh;
  }
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const oc = out.getContext('2d')!;
  oc.imageSmoothingEnabled = true;
  oc.imageSmoothingQuality = 'high';
  oc.fillStyle = '#000';
  oc.fillRect(0, 0, tw, th);
  oc.drawImage(tmp, 0, 0, cw, ch, 0, 0, tw, th);
  return out;
}

const CONFIG_DEFAULT = {
  gamma: 1,
  blackPoint: 0,
  whitePoint: 255,
  threshold: 255,
  xSquares: 100,
  ySquares: 100,
  minSquareWidth: '-2%',
  maxSquareWidth: '102%',
  bgOpacity: 1,
  fillOpacity: 1,
};

export type SlatLayer = {
  type: 'image' | 'video' | 'canvas';
  src?: string;
  el?: any;
  uv?: number[];
  flipX?: boolean;
  flipY?: boolean;
  loop?: boolean;
  cut?: number;
  fade?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config?: any;
};

type SlatState = {
  layer: SlatLayer;
  tex: WebGLTexture;
  ready: boolean | string;
  uploaded: boolean;
  lastTime: number;
  el: any;
  video: PoolEntry | null;
  session: { active: boolean } | null;
  tw: number;
  th: number;
  cut: number;
  fade: number;
};

/**
 * slatCanvas(canvas, layers, {bg, fill})
 * layers: [{type:'image'|'video'|'canvas', src|el, uv?, flipX?, flipY?, loop?, cut?, fade?, config:{...}}]
 */
export function slatCanvas(
  canvas: HTMLCanvasElement,
  layers: SlatLayer[],
  opts: { bg: string; fill: string },
) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return { layers, destroy() {}, ok: false as const };
  const bg = hexRGBA(opts.bg, 1);
  const fill = hexRGBA(opts.fill, 1);

  function compile(type: number, src: string) {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, src);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
      console.error(gl!.getShaderInfoLog(s), src);
    }
    return s;
  }
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U: Record<string, WebGLUniformLocation | null> = {};
  [
    'uTex', 'uRect', 'uTexel', 'uGrid', 'uFlip', 'uCut', 'uGamma', 'uBlackPoint', 'uWhitePoint',
    'uThreshold', 'uMinW', 'uMaxW', 'uBg', 'uFill', 'uBgOpacity', 'uFillOpacity', 'uFade',
  ].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  const states: SlatState[] = layers.map((layer) => {
    const cfg = Object.assign({}, CONFIG_DEFAULT, layer.config || {});
    layer.config = cfg;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return {
      layer,
      tex,
      ready: false,
      uploaded: false,
      lastTime: -1,
      el: null,
      video: null,
      session: null,
      tw: Math.max(1, Math.round(cfg.xSquares * 3)),
      th: Math.max(1, Math.round(cfg.ySquares * 3)),
      cut: layer.cut != null ? layer.cut : layer.type === 'video' ? 0.01 : 0.035,
      fade: layer.fade || 0,
    };
  });

  /* attach sources */
  states.forEach((st) => {
    const layer = st.layer;
    if (layer.type === 'video') {
      const v = getVideo(layer.src!, layer.loop !== false);
      st.video = v;
      st.el = v.el;
      st.session = { active: false };
      v.sessions.add(st.session);
      if (v.ready) st.ready = true;
      if (v.el.readyState >= 2) st.ready = true;
    } else if (layer.type === 'canvas') {
      st.el = layer.el;
      st.ready = true;
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        st.ready = true;
        upload(st);
      };
      img.src = layer.src!;
      st.el = img;
    }
  });

  /* canvas-source layers have no load event — upload once immediately */
  states.forEach((st) => {
    if (st.layer.type === 'canvas' && st.el) upload(st);
  });

  function upload(st: SlatState) {
    const src = st.el;
    if (!src) return;
    if (st.video && st.video.el.readyState < 2) return;
    const small = downscale(src, st.tw, st.th, st.layer.uv);
    if (!small) return;
    gl!.bindTexture(gl!.TEXTURE_2D, st.tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, small);
    st.uploaded = true;
  }

  let dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let cssW = 1;
  let cssH = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    cssW = Math.max(1, r.width);
    cssH = Math.max(1, r.height);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
    }
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  function draw() {
    /* transparent clearing: layers paint their own bg (bgOpacity:0 keeps the page behind) */
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    const H = canvas.height;
    states.forEach((st) => {
      const layer = st.layer;
      const cfg = layer.config;
      if (st.video) {
        if (st.session && st.session.active && !st.video.ended) {
          const t = st.video.el.currentTime;
          if (t !== st.lastTime) {
            st.lastTime = t;
            upload(st);
          }
        }
      }
      if (!st.ready || !st.uploaded) return;
      const rect = cfg.rect || { x: 0, y: 0, width: '100%', height: '100%' };
      const x = parseRectVal(rect.x, cssW, cssW, cssH);
      const y = parseRectVal(rect.y, cssH, cssW, cssH);
      const w = parseRectVal(rect.width, cssW, cssW, cssH);
      const h = parseRectVal(rect.height, cssH, cssW, cssH);
      const by = H - y * dpr - h * dpr;
      const rectPx = [x * dpr, by, w * dpr, h * dpr];
      if (w <= 0 || h <= 0) return;

      gl!.uniform1i(U.uTex!, 0);
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, st.tex);
      gl!.uniform4f(U.uRect!, rectPx[0], rectPx[1], rectPx[2], rectPx[3]);
      gl!.uniform2f(U.uGrid!, cfg.xSquares, cfg.ySquares);
      gl!.uniform2f(U.uTexel!, 1 / st.tw, 1 / st.th);
      gl!.uniform2f(U.uFlip!, layer.flipX ? 1 : 0, layer.flipY ? 1 : 0);
      gl!.uniform1f(U.uCut!, st.cut);
      gl!.uniform1f(U.uGamma!, cfg.gamma);
      gl!.uniform1f(U.uBlackPoint!, cfg.blackPoint);
      gl!.uniform1f(U.uWhitePoint!, cfg.whitePoint);
      gl!.uniform1f(U.uThreshold!, cfg.threshold);
      gl!.uniform1f(U.uMinW!, parseCell(cfg.minSquareWidth));
      gl!.uniform1f(U.uMaxW!, parseCell(cfg.maxSquareWidth));
      const bgc = hexRGBA(cfg.bgColor || opts.bg, 1);
      const fll = hexRGBA(cfg.fillColor || opts.fill, 1);
      gl!.uniform4f(U.uBg!, bgc[0], bgc[1], bgc[2], bgc[3]);
      gl!.uniform4f(U.uFill!, fll[0], fll[1], fll[2], fll[3]);
      gl!.uniform1f(U.uBgOpacity!, cfg.bgOpacity);
      gl!.uniform1f(U.uFillOpacity!, cfg.fillOpacity);
      gl!.uniform1f(U.uFade!, st.fade);
      gl!.enable(gl!.SCISSOR_TEST);
      gl!.scissor(
        Math.max(0, Math.round(rectPx[0])),
        Math.max(0, Math.round(rectPx[1])),
        Math.max(1, Math.round(rectPx[2])),
        Math.max(1, Math.round(rectPx[3])),
      );
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.disable(gl!.SCISSOR_TEST);
    });
  }

  let running = false;
  let raf = 0;
  function loop() {
    if (!running) return;
    draw();
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (running) return;
    running = true;
    loop();
  }
  function setSessions(active: boolean) {
    states.forEach((st) => {
      if (st.session) st.session.active = active;
    });
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    setSessions(false);
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          start();
          setSessions(true);
          states.forEach((st) => {
            if (st.video) syncPlay(st.video);
          });
        } else {
          stop();
          states.forEach((st) => {
            if (st.video) syncPlay(st.video);
          });
        }
      });
    },
    { rootMargin: '20% 0px 20% 0px' },
  );
  io.observe(canvas);

  /* 8s timeout: stop waiting, but late clips still upload when they land */
  const timeout = window.setTimeout(() => {
    states.forEach((st) => {
      if (!st.ready) st.ready = 'timeout';
    });
  }, 8000);

  function destroy() {
    window.clearTimeout(timeout);
    stop();
    io.disconnect();
    ro.disconnect();
    states.forEach((st) => {
      if (st.session && st.video) {
        st.video.sessions.delete(st.session);
        syncPlay(st.video);
      }
    });
  }
  return { layers, destroy, states, redraw: draw, ok: true as const };
}

export const Slat = { slatCanvas, getVideo, downscale, hexRGBA, REDUCE, videoPool };
