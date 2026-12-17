import { useEffect, useRef } from 'react';

type HeroPetalsProps = {
  dispersed: boolean;
  reducedMotion: boolean;
  onReady: () => void;
  ambient?: boolean;
};

type PetalLayer = 'back' | 'mid' | 'front';

type Palette = {
  light: string;
  mid: string;
  deep: string;
};

type FieldSettings = {
  layer: PetalLayer;
  desktopCount: number;
  mobileCount: number;
  desktopScale: [number, number];
  mobileScale: [number, number];
  avoidX: number;
  avoidY: number;
  ringBias: number;
  opacity: [number, number];
};

type BasePetal = {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
  color: number;
  layer: PetalLayer;
  ring: boolean;
};

type Petal = BasePetal & {
  phase: number;
  phase2: number;
  bobAmp: number;
  bobSpeed: number;
  orbitFactor: number;
  radialFactor: number;
  spinSpeed: number;
  flipAmp: number;
  flipSpeed: number;
  flipPhase: number;
  scatterDistance: number;
  scatterTangent: number;
  scatterSpin: number;
  fallDelay: number;
  fallSpeed: number;
  fallXPhase: number;
};

type Dust = {
  x: number;
  y: number;
  radius: number;
  color: string;
  opacity: number;
  phase: number;
  drift: number;
  fallSpeed: number;
};

type Sprites = {
  sharp: HTMLCanvasElement[];
  soft: HTMLCanvasElement[];
  blurred: HTMLCanvasElement[];
};

const TAU = Math.PI * 2;

const PETAL_PATH =
  'M50 6 C66 16 84 37 90 62 C96 88 86 112 68 128 C62 134 56 138 52 135 C51 136 50 137 50 137 C50 137 49 136 48 135 C44 138 38 134 32 128 C14 112 4 88 10 62 C16 37 34 16 50 6 Z';

const VEIN_MAIN = 'M50 25 C53 58 54 96 50 128';
const VEIN_LEFT = 'M49 71 C38 67 27 70 19 80';
const VEIN_RIGHT = 'M51 48 C62 43 74 44 83 53';

const PALETTES: Palette[] = [
  { light: '#fff7fb', mid: '#ffd4e3', deep: '#f2a5c0' },
  { light: '#fffafc', mid: '#ffe3ec', deep: '#f5b5cc' },
  { light: '#ffffff', mid: '#fbf1f4', deep: '#ead6df' },
  { light: '#fffdf8', mid: '#ffefd8', deep: '#f4cfa0' },
  { light: '#fffaff', mid: '#f2e6ff', deep: '#d6b9f5' },
];

const COLOR_WEIGHTS = [0.34, 0.28, 0.2, 0.1, 0.08];

const SHAPE = { width: 320, height: 448, scale: 2.8 };

const GROUPS: FieldSettings[] = [
  {
    layer: 'back',
    desktopCount: 150,
    mobileCount: 76,
    desktopScale: [0.09, 0.25],
    mobileScale: [0.07, 0.16],
    avoidX: 0.32,
    avoidY: 0.25,
    ringBias: 0.9,
    opacity: [0.58, 0.9],
  },
  {
    layer: 'mid',
    desktopCount: 70,
    mobileCount: 34,
    desktopScale: [0.24, 0.56],
    mobileScale: [0.17, 0.34],
    avoidX: 0.35,
    avoidY: 0.28,
    ringBias: 0.9,
    opacity: [0.64, 0.92],
  },
  {
    layer: 'front',
    desktopCount: 20,
    mobileCount: 10,
    desktopScale: [0.7, 1.1],
    mobileScale: [0.44, 0.68],
    avoidX: 0.4,
    avoidY: 0.35,
    ringBias: 0.95,
    opacity: [0.56, 0.82],
  },
];

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex: string, alpha: number) {
  const value = hex.replace('#', '');
  const normalized =
    value.length === 3
      ? value
          .split('')
          .map((character) => character + character)
          .join('')
      : value;
  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function createBaseSprite(palette: Palette) {
  const canvas = document.createElement('canvas');
  canvas.width = SHAPE.width;
  canvas.height = SHAPE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.translate(SHAPE.width / 2, SHAPE.height / 2);
  ctx.scale(SHAPE.scale, SHAPE.scale);
  ctx.translate(-50, -70);

  const path = new Path2D(PETAL_PATH);
  const gradient = ctx.createLinearGradient(10, 8, 88, 132);
  gradient.addColorStop(0, hexToRgba(palette.light, 0.98));
  gradient.addColorStop(0.45, hexToRgba(palette.mid, 0.94));
  gradient.addColorStop(1, hexToRgba(palette.deep, 0.84));

  ctx.shadowColor = 'rgba(19, 51, 80, 0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = gradient;
  ctx.fill(path);

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.save();
  ctx.clip(path);
  const shine = ctx.createRadialGradient(34, 25, 0, 34, 25, 76);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
  shine.addColorStop(0.45, 'rgba(255, 255, 255, 0.2)');
  shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, 100, 140);
  ctx.restore();

  ctx.strokeStyle = 'rgba(166, 89, 113, 0.25)';
  ctx.lineWidth = 1.1;
  ctx.stroke(new Path2D(VEIN_MAIN));
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = 'rgba(166, 89, 113, 0.2)';
  ctx.lineWidth = 0.9;
  ctx.stroke(new Path2D(VEIN_LEFT));
  ctx.stroke(new Path2D(VEIN_RIGHT));
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(248, 255, 255, 0.42)';
  ctx.lineWidth = 1.1;
  ctx.stroke(path);

  return canvas;
}

function blurSprite(source: HTMLCanvasElement, blur: number) {
  const canvas = document.createElement('canvas');
  canvas.width = SHAPE.width;
  canvas.height = SHAPE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return source;
  if ('filter' in ctx) ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(source, 0, 0);
  return canvas;
}

function createSprites(): Sprites {
  const sharp = PALETTES.map(createBaseSprite);
  return {
    sharp,
    soft: sharp.map((sprite) => blurSprite(sprite, 1.8)),
    blurred: sharp.map((sprite) => blurSprite(sprite, 5.6)),
  };
}

function pickColor(rand: () => number) {
  let cursor = rand();
  for (let index = 0; index < COLOR_WEIGHTS.length; index += 1) {
    cursor -= COLOR_WEIGHTS[index];
    if (cursor <= 0) return index;
  }
  return COLOR_WEIGHTS.length - 1;
}

function generateField(width: number, height: number, ambient = false) {
  const rand = mulberry32(2026121602);
  const mobile = width < 620;
  const countScale = ambient ? 0.45 : 1;
  const ringBase = Math.min(width, height);
  const centerX = width / 2;
  const centerY = height / 2;
  const petals: BasePetal[] = [];

  const pickPosition = (settings: FieldSettings): { x: number; y: number; ring: boolean } => {
    if (rand() < settings.ringBias) {
      const angle = rand() * TAU;
      const radius = (0.26 + rand() * 0.22) * ringBase;
      return {
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
        ring: true,
      };
    }

    for (let attempt = 0; attempt < 60; attempt += 1) {
      const x = rand() * (width + 120) - 60;
      const y = rand() * (height + 120) - 60;
      const nx = (x - width / 2) / (width * settings.avoidX);
      const ny = (y - height / 2) / (height * settings.avoidY);
      if (nx * nx + ny * ny < 1) continue;
      return { x, y, ring: false };
    }
    return { x: rand() * width, y: rand() * height, ring: false };
  };

  for (const settings of GROUPS) {
    const baseCount = mobile ? settings.mobileCount : settings.desktopCount;
    const count = Math.max(ambient ? 2 : 1, Math.round(baseCount * countScale));
    const [scaleMin, scaleMax] = mobile ? settings.mobileScale : settings.desktopScale;
    const [opacityMin, opacityMax] = settings.opacity;
    for (let index = 0; index < count; index += 1) {
      const position = pickPosition(settings);
      const scale = scaleMin + rand() * (scaleMax - scaleMin);
      const rotation = rand() * 360;
      const opacity = opacityMin + rand() * (opacityMax - opacityMin);
      petals.push({
        ...position,
        layer: settings.layer,
        rotation,
        scale,
        opacity,
        color: pickColor(rand),
      });
    }
  }

  const dustRng = rand;
  const dustCount = Math.round((mobile ? 80 : 160) * (ambient ? 0.3 : 1));
  const dust: Dust[] = [];
  for (let index = 0; index < dustCount; index += 1) {
    dust.push({
      x: dustRng() * width,
      y: dustRng() * height,
      radius: 0.7 + dustRng() * 2.1,
      color: dustRng() > 0.76 ? '#fff1cb' : '#ffffff',
      opacity: 0.16 + dustRng() * 0.42,
      phase: 0,
      drift: 0,
      fallSpeed: 0,
    });
  }

  const motionRand = mulberry32(2026121604);
  const animated: Petal[] = petals.map((petal) => ({
    ...petal,
    phase: motionRand() * TAU,
    phase2: motionRand() * TAU,
    bobAmp:
      (petal.layer === 'front' ? 4.5 : petal.layer === 'mid' ? 3.2 : 2.2) +
      motionRand() * (petal.layer === 'front' ? 5.5 : petal.layer === 'mid' ? 4.2 : 3),
    bobSpeed: 0.26 + motionRand() * 0.34,
    orbitFactor: petal.ring ? 0.8 + motionRand() * 0.45 : 0,
    radialFactor: petal.ring ? motionRand() * 0.017 : 0,
    spinSpeed: (motionRand() - 0.5) * 0.045,
    flipAmp: 0.06 + motionRand() * 0.14,
    flipSpeed: 0.22 + motionRand() * 0.32,
    flipPhase: motionRand() * TAU,
    scatterDistance: (0.12 + motionRand() * 0.42) * ringBase,
    scatterTangent: (motionRand() - 0.5) * 0.16 * ringBase,
    scatterSpin: (motionRand() - 0.5) * 1.6,
    fallDelay: petal.ring ? 0 : motionRand() * 7,
    fallSpeed: petal.ring ? 0 : 5 + motionRand() * 12,
    fallXPhase: motionRand() * TAU,
  }));

  const animatedDust: Dust[] = dust.map((particle) => ({
    ...particle,
    phase: motionRand() * TAU,
    drift: (motionRand() - 0.5) * 0.8,
    fallSpeed: 1.2 + motionRand() * 2.2,
  }));

  return { petals: animated, dust: animatedDust };
}

export default function HeroPetals({
  dispersed,
  reducedMotion,
  onReady,
  ambient = false,
}: HeroPetalsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dispersedRef = useRef(dispersed);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    dispersedRef.current = dispersed;
  }, [dispersed]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onReadyRef.current();
      return;
    }

    const sprites = createSprites();
    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let field = generateField(width, height, ambient);
    let frame = 0;
    let ready = false;
    let disposed = false;
    let visible = true;
    let start = 0;
    let last = 0;
    let scatter = dispersedRef.current ? 1 : 0;
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false };

    const announceReady = () => {
      if (ready) return;
      ready = true;
      onReadyRef.current();
    };

    const configure = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      field = generateField(width, height, ambient);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };

    const draw = (now: number, elapsed: number) => {
      const centerX = width / 2;
      const centerY = height / 2;
      const orbit = elapsed * 0.0035;
      const currentScatter = scatter;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      for (const petal of field.petals) {
        let x = petal.x;
        let y = petal.y;

        if (petal.ring) {
          const angle = orbit * petal.orbitFactor;
          const dx = x - centerX;
          const dy = y - centerY;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const pulse =
            (Math.sin(elapsed * 0.19 + petal.phase) - Math.sin(petal.phase)) * petal.radialFactor;
          const radius = 1 + pulse;
          x = centerX + (dx * cos - dy * sin) * radius;
          y = centerY + (dx * sin + dy * cos) * radius;
        } else if (elapsed > petal.fallDelay) {
          const range = height + 160;
          const fall = (elapsed - petal.fallDelay) * petal.fallSpeed;
          y = ((((y + 80 + fall) % range) + range) % range) - 80;
          x += Math.sin(elapsed * 0.42 + petal.fallXPhase) * 14;
        }

        x +=
          (Math.sin(elapsed * petal.bobSpeed + petal.phase) - Math.sin(petal.phase)) *
          petal.bobAmp;
        y +=
          (Math.cos(elapsed * petal.bobSpeed * 0.8 + petal.phase2) - Math.cos(petal.phase2)) *
          petal.bobAmp;

        const radialX = x - centerX;
        const radialY = y - centerY;
        const radialLength = Math.hypot(radialX, radialY) || 1;
        const radialUnitX = radialX / radialLength;
        const radialUnitY = radialY / radialLength;

        x += radialUnitX * currentScatter * petal.scatterDistance;
        y += radialUnitY * currentScatter * petal.scatterDistance;
        x += -radialUnitY * currentScatter * petal.scatterTangent;
        y += radialUnitX * currentScatter * petal.scatterTangent;

        let pointerBoost = 0;
        if (pointer.active && !reducedMotion) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const distance = Math.hypot(dx, dy) || 1;
          const falloff = Math.max(0, 1 - distance / 180);
          const push = falloff * falloff * 34;
          x += (dx / distance) * push;
          y += (dy / distance) * push;
          pointerBoost = falloff * 0.22;
        }

        const rotation =
          (petal.rotation * Math.PI) / 180 +
          elapsed * petal.spinSpeed +
          currentScatter * petal.scatterSpin;
        const flip =
          1 -
          petal.flipAmp *
            (Math.cos(elapsed * petal.flipSpeed + petal.flipPhase) -
              Math.cos(petal.flipPhase));
        const scale = petal.scale * (1 + pointerBoost * 0.3);
        const spriteSet =
          petal.layer === 'front' ? sprites.blurred : petal.layer === 'mid' ? sprites.soft : sprites.sharp;
        const sprite = spriteSet[petal.color];
        const drawWidth = (SHAPE.width / SHAPE.scale) * scale;
        const drawHeight = drawWidth * (SHAPE.height / SHAPE.width);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.scale(flip, 1);
        ctx.globalAlpha = Math.min(1, petal.opacity + pointerBoost);
        ctx.drawImage(sprite, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        ctx.restore();
      }

      for (const particle of field.dust) {
        const y = ((particle.y + elapsed * particle.fallSpeed) % (height + 24)) - 12;
        const x = particle.x + Math.sin(elapsed * 0.24 + particle.phase) * particle.drift * 8;
        const twinkle = 0.7 + 0.3 * Math.sin(elapsed * 0.55 + particle.phase);
        ctx.globalAlpha = particle.opacity * twinkle * (1 - currentScatter * 0.25);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(x, y, particle.radius, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!ready && now) {
        announceReady();
      }
    };

    const pointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        pointer.active = false;
        return;
      }
      pointer.targetX = x;
      pointer.targetY = y;
      if (!pointer.active) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
      }
    };

    const pointerLeave = () => {
      pointer.active = false;
    };

    configure();

    if (reducedMotion) {
      draw(0, 0);
      announceReady();
      const reduceResize = () => {
        configure();
        draw(0, 0);
      };
      window.addEventListener('resize', reduceResize);
      return () => {
        disposed = true;
        window.removeEventListener('resize', reduceResize);
      };
    }

    const onResize = () => {
      configure();
      start = performance.now();
      last = start;
    };
    if (!ambient) {
      window.addEventListener('pointermove', pointerMove, { passive: true });
      window.addEventListener('pointerleave', pointerLeave);
    }
    window.addEventListener('resize', onResize);

    start = performance.now();
    last = start;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.01 },
      );
      observer.observe(canvas);
    }

    const tick = (now: number) => {
      if (disposed) return;
      if (!visible) {
        last = now;
        frame = window.requestAnimationFrame(tick);
        return;
      }
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      const elapsed = (now - start) / 1000;
      const scatterTarget = dispersedRef.current ? 1 : 0;
      scatter += (scatterTarget - scatter) * (1 - Math.exp(-6.2 * delta));
      if (Math.abs(scatterTarget - scatter) < 0.0005) scatter = scatterTarget;

      const pointerEase = 1 - Math.exp(-3.4 * delta);
      pointer.x += (pointer.targetX - pointer.x) * pointerEase;
      pointer.y += (pointer.targetY - pointer.y) * pointerEase;

      draw(now, elapsed);
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      if (!ambient) {
        window.removeEventListener('pointermove', pointerMove);
        window.removeEventListener('pointerleave', pointerLeave);
      }
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, [reducedMotion, ambient]);

  return <canvas ref={canvasRef} className="hero-petals" aria-hidden="true" />;
}
