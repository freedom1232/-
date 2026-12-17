import { useEffect, useRef } from 'react';
import { descentChapters } from '../lib/descent';
import { raw } from '../lib/sample';

type ProgressRef = { current: number };

type Props = {
  progressRef: ProgressRef;
  inView: boolean;
  reducedMotion: boolean;
};

const TAU = Math.PI * 2;
const INK_RGB: [number, number, number] = [6, 29, 49];
const CHAPTER_COUNT = descentChapters.length;

const RECEIPT_COLORS: [number, number, number][] = [
  [139, 101, 27],
  [86, 107, 22],
  [191, 69, 40],
  [53, 90, 152],
  [107, 75, 180],
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const frac = (value: number) => value - Math.floor(value);

const rgba = (rgb: [number, number, number], alpha: number) =>
  `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

const weeklyRates = raw.weekly.map((week) => week.read_rate);
const weeklyMin = Math.min(...weeklyRates);
const weeklyMax = Math.max(...weeklyRates);
const driverGroups = raw.by_content;
const driverMaxShare = Math.max(
  ...driverGroups.map((group) => Math.abs(group.share_of_change)),
  0.001,
);
const videoGroup = driverGroups.findIndex((group) => group.label === '视频');
const anomalyRates = raw.anomaly.weekly.map((week) => week.read_rate);
const anomalyMin = Math.min(...anomalyRates);
const anomalyMax = Math.max(...anomalyRates);
const anomalyIndex = Math.max(
  0,
  raw.anomaly.weekly.findIndex((week) => week.date === raw.anomaly.date),
);

type Dust = {
  angle: number;
  depth: number;
  speed: number;
  size: number;
  brightness: number;
};

function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let result = Math.imul(state ^ (state >>> 15), 1 | state);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

const random = makeRandom(20261216);

const dust: Dust[] = Array.from({ length: 150 }, () => ({
  angle: random() * TAU,
  depth: random(),
  speed: 0.25 + random() * 0.95,
  size: 0.45 + random() * 1.35,
  brightness: 0.12 + random() * 0.34,
}));

function drawInstrumentBase(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.save();

  ctx.strokeStyle = rgba(INK_RGB, 0.38);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = rgba(INK_RGB, 0.16);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, 0, TAU);
  ctx.stroke();

  for (let tick = 0; tick < 72; tick += 1) {
    const angle = (tick / 72) * TAU;
    const long = tick % 6 === 0;
    const inner = radius * (long ? 1.022 : 1.026);
    const outer = radius * (long ? 1.075 : 1.05);
    ctx.strokeStyle = rgba(INK_RGB, long ? 0.35 : 0.18);
    ctx.lineWidth = long ? 1.2 : 0.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRingAura(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rgb: [number, number, number],
  alpha: number,
) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'source-over';
  const aura = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.7);
  aura.addColorStop(0, rgba(rgb, 0.12));
  aura.addColorStop(0.52, rgba(rgb, 0.055));
  aura.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawCoverPattern(
  ctx: CanvasRenderingContext2D,
  radius: number,
  time: number,
) {
  const rgb = descentChapters[0].accentRgb;
  const count = 180;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * TAU;
    const breathe = 0.5 + 0.5 * Math.sin(i * 1.31 + time * 0.24);
    const ringRadius = radius * (0.93 + 0.022 * Math.sin(i * 0.71 + time * 0.18));
    ctx.fillStyle = rgba(rgb, 0.16 + breathe * 0.44);
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * ringRadius,
      Math.sin(angle) * ringRadius,
      i % 5 === 0 ? 1.7 : 0.92,
      0,
      TAU,
    );
    ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = rgba(rgb, 0.18);
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.77, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawRowsPattern(ctx: CanvasRenderingContext2D, radius: number) {
  const rgb = descentChapters[1].accentRgb;
  const rows = 12;
  const dots = 64;

  for (let row = 0; row < rows; row += 1) {
    const rowRadius = radius * (0.5 + (row / (rows - 1)) * 0.45);
    const rowAlpha = 0.16 + (row / (rows - 1)) * 0.33;
    for (let dot = 0; dot < dots; dot += 1) {
      const angle =
        (dot / dots) * TAU +
        (row % 2 === 0 ? 0 : TAU / dots / 2) +
        row * 0.012;
      const pointRadius = rowRadius + (dot % 2 === 0 ? 0.8 : -0.8);
      ctx.fillStyle = rgba(rgb, rowAlpha);
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * pointRadius,
        Math.sin(angle) * pointRadius,
        0.85,
        0,
        TAU,
      );
      ctx.fill();
    }
  }
}

function drawWindowPattern(ctx: CanvasRenderingContext2D, radius: number) {
  const rgb = descentChapters[2].accentRgb;
  const baseRadius = radius * 0.62;

  ctx.save();
  ctx.strokeStyle = rgba(INK_RGB, 0.18);
  ctx.lineWidth = 1;
  for (let week = 0; week < weeklyRates.length; week += 1) {
    const angle = -Math.PI / 2 + (week / weeklyRates.length) * TAU;
    const normalized = (weeklyRates[week] - weeklyMin) / (weeklyMax - weeklyMin || 1);
    const length = radius * (0.06 + normalized * 0.25);
    const color =
      week >= 8
        ? rgba(rgb, 0.95)
        : week >= 4
          ? rgba(INK_RGB, 0.4)
          : rgba(INK_RGB, 0.16);

    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, radius * 0.021);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * baseRadius, Math.sin(angle) * baseRadius);
    ctx.lineTo(
      Math.cos(angle) * (baseRadius + length),
      Math.sin(angle) * (baseRadius + length),
    );
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
      Math.cos(angle) * (baseRadius + length),
      Math.sin(angle) * (baseRadius + length),
      Math.max(1.2, radius * 0.014),
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.restore();
}

function drawDriverPattern(ctx: CanvasRenderingContext2D, radius: number) {
  const rgb = descentChapters[3].accentRgb;
  const baseRadius = radius * 0.63;

  ctx.save();
  ctx.strokeStyle = rgba(INK_RGB, 0.18);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius, 0, TAU);
  ctx.stroke();

  driverGroups.forEach((group, index) => {
    const angle = -Math.PI / 2 + (index / driverGroups.length) * TAU;
    const share = Math.abs(group.share_of_change) / driverMaxShare;
    const startRadius = baseRadius;
    const endRadius = baseRadius + radius * (0.055 + share * 0.27);
    const isVideo = index === videoGroup;

    ctx.strokeStyle = isVideo ? rgba(rgb, 0.96) : rgba(INK_RGB, 0.3 - index * 0.045);
    ctx.lineWidth = Math.max(4, radius * (isVideo ? 0.055 : 0.033));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * startRadius, Math.sin(angle) * startRadius);
    ctx.lineTo(Math.cos(angle) * endRadius, Math.sin(angle) * endRadius);
    ctx.stroke();

    for (let mark = 1; mark <= 3; mark += 1) {
      const pointRadius = startRadius + ((endRadius - startRadius) * mark) / 4;
      ctx.fillStyle = isVideo ? rgba(rgb, 0.95) : rgba(INK_RGB, 0.34);
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * pointRadius,
        Math.sin(angle) * pointRadius,
        Math.max(1.2, radius * 0.012),
        0,
        TAU,
      );
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawExceptionPattern(ctx: CanvasRenderingContext2D, radius: number) {
  const rgb = descentChapters[4].accentRgb;
  const points = anomalyRates.map((rate, index) => {
    const angle = -Math.PI / 2 + (index / anomalyRates.length) * TAU;
    const normalized = (rate - anomalyMin) / (anomalyMax - anomalyMin || 1);
    const pointRadius = radius * (0.52 + normalized * 0.4);
    return {
      x: Math.cos(angle) * pointRadius,
      y: Math.sin(angle) * pointRadius,
      angle,
      pointRadius,
      isAnomaly: index === anomalyIndex,
    };
  });

  const medianNormalized =
    (raw.anomaly.median - anomalyMin) / (anomalyMax - anomalyMin || 1);
  const medianRadius = radius * (0.52 + medianNormalized * 0.4);

  ctx.save();
  ctx.strokeStyle = rgba(INK_RGB, 0.24);
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, medianRadius, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = rgba(INK_RGB, 0.34);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();

  points.forEach((point) => {
    if (point.isAnomaly) {
      ctx.strokeStyle = rgba(rgb, 0.48);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();

      ctx.fillStyle = rgba(rgb, 0.96);
      ctx.beginPath();
      ctx.arc(point.x, point.y, Math.max(3.2, radius * 0.022), 0, TAU);
      ctx.fill();

      ctx.strokeStyle = rgba(rgb, 0.45);
      ctx.beginPath();
      ctx.arc(point.x, point.y, Math.max(7, radius * 0.045), 0, TAU);
      ctx.stroke();
    } else {
      ctx.fillStyle = rgba(INK_RGB, 0.6);
      ctx.beginPath();
      ctx.arc(point.x, point.y, Math.max(1.3, radius * 0.011), 0, TAU);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawReceiptPattern(ctx: CanvasRenderingContext2D, radius: number) {
  const ringRadius = radius * 0.84;
  const gap = 0.08;

  ctx.save();
  RECEIPT_COLORS.forEach((rgb, index) => {
    const start = -Math.PI / 2 + (index / RECEIPT_COLORS.length) * TAU + gap / 2;
    const end =
      -Math.PI / 2 + ((index + 1) / RECEIPT_COLORS.length) * TAU - gap / 2;
    ctx.strokeStyle = rgba(rgb, 0.82);
    ctx.lineWidth = Math.max(5, radius * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, start, end);
    ctx.stroke();

    const mid = (start + end) / 2;
    ctx.fillStyle = rgba(rgb, 0.92);
    ctx.beginPath();
    ctx.arc(
      Math.cos(mid) * radius * 0.63,
      Math.sin(mid) * radius * 0.63,
      Math.max(2, radius * 0.016),
      0,
      TAU,
    );
    ctx.fill();
  });

  ctx.strokeStyle = rgba(INK_RGB, 0.34);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.58, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

const chapterPatterns = [
  drawCoverPattern,
  drawRowsPattern,
  drawWindowPattern,
  drawDriverPattern,
  drawExceptionPattern,
  drawReceiptPattern,
] as const;

export default function DataDescentScene({
  progressRef,
  inView,
  reducedMotion,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let disposed = false;
    let scrollFrame = 0;
    const startedAt = performance.now();

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      const progress = clamp(progressRef.current, 0, 1);
      const desktop = width >= 900;
      const focusX = desktop ? width * 0.72 : width * 0.5;
      const focusY = desktop ? height * 0.5 : height * 0.3;
      const minDim = Math.min(width, height);
      const maxDim = Math.max(width, height);
      const radius = minDim * (desktop ? 0.29 : 0.34);
      const tunnelRadius = maxDim * (desktop ? 0.72 : 0.8);

      const chapterPosition = Math.min(
        progress * CHAPTER_COUNT,
        CHAPTER_COUNT - 0.00001,
      );
      const chapterIndex = Math.floor(chapterPosition);
      const local = chapterPosition - chapterIndex;
      const chapter = descentChapters[chapterIndex];
      const nextIndex = chapterIndex < CHAPTER_COUNT - 1 ? chapterIndex + 1 : null;
      const transition = Math.max(0, (local - 0.82) / 0.18);
      const currentAlpha =
        nextIndex !== null ? 1 - Math.min(1, transition) : 1;
      const nextAlpha =
        nextIndex !== null ? Math.min(1, transition) : 0;
      const accentRgb = chapter.accentRgb;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dpr = canvas.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const lens = ctx.createRadialGradient(
        focusX,
        focusY,
        0,
        focusX,
        focusY,
        radius * 1.72,
      );
      lens.addColorStop(0, 'rgba(249, 244, 234, 0.8)');
      lens.addColorStop(0.55, 'rgba(249, 244, 234, 0.46)');
      lens.addColorStop(1, 'rgba(249, 244, 234, 0)');
      ctx.fillStyle = lens;
      ctx.beginPath();
      ctx.arc(focusX, focusY, radius * 1.72, 0, TAU);
      ctx.fill();

      const flow = progress * 2.4 + time * 0.018;
      ctx.save();
      for (let ring = 0; ring < 22; ring += 1) {
        const depth = frac(ring / 22 - flow);
        const near = 1 - depth;
        if (near < 0.015) continue;
        const distance = 12 + tunnelRadius * Math.pow(near, 2);
        const alpha = 0.045 + 0.18 * Math.pow(near, 2.1);
        ctx.strokeStyle = rgba(INK_RGB, alpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(focusX, focusY, distance, 0, TAU);
        ctx.stroke();
      }

      const rayLength = tunnelRadius * 0.88;
      ctx.strokeStyle = rgba(INK_RGB, 0.045);
      ctx.lineWidth = 1;
      for (let ray = 0; ray < 36; ray += 1) {
        const angle = (ray / 36) * TAU + flow * 0.045;
        ctx.beginPath();
        ctx.moveTo(
          focusX + Math.cos(angle) * radius * 1.22,
          focusY + Math.sin(angle) * radius * 1.22,
        );
        ctx.lineTo(
          focusX + Math.cos(angle) * rayLength,
          focusY + Math.sin(angle) * rayLength,
        );
        ctx.stroke();
      }

      dust.forEach((particle) => {
        const depth = frac(particle.depth - flow * particle.speed);
        const near = 1 - depth;
        if (near < 0.02) return;
        const distance = 14 + tunnelRadius * Math.pow(near, 1.85);
        const angle = particle.angle + flow * 0.09 * (0.4 + particle.speed * 0.2);
        const x = focusX + Math.cos(angle) * distance;
        const y = focusY + Math.sin(angle) * distance;
        ctx.fillStyle = `rgba(157, 109, 31, ${particle.brightness * (0.25 + near)})`;
        ctx.beginPath();
        ctx.arc(x, y, particle.size * (0.35 + near * 0.85), 0, TAU);
        ctx.fill();
      });
      ctx.restore();

      if (currentAlpha < 1 && nextIndex !== null) {
        drawRingAura(
          ctx,
          focusX,
          focusY,
          radius,
          descentChapters[nextIndex].accentRgb,
          nextAlpha,
        );
      }
      drawRingAura(ctx, focusX, focusY, radius, accentRgb, currentAlpha);

      ctx.save();
      ctx.translate(focusX, focusY);
      ctx.rotate(time * 0.022);
      drawInstrumentBase(ctx, radius);

      if (nextIndex !== null && nextAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = nextAlpha;
        chapterPatterns[nextIndex](ctx, radius, time);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = currentAlpha;
      chapterPatterns[chapterIndex](ctx, radius, time);
      ctx.restore();
      ctx.restore();

    };

    size();

    if (reducedMotion) {
      const redraw = () => {
        if (scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          draw(0);
        });
      };
      const handleResize = () => {
        size();
        redraw();
      };
      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', redraw, { passive: true });
      draw(0);

      return () => {
        disposed = true;
        cancelAnimationFrame(scrollFrame);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', redraw);
      };
    }

    const handleResize = () => size();
    window.addEventListener('resize', handleResize);

    const frame = (now: number) => {
      if (disposed) return;
      draw((now - startedAt) / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
    };
  }, [inView, progressRef, reducedMotion]);

  return <canvas ref={canvasRef} className="dd-canvas" aria-hidden="true" />;
}
