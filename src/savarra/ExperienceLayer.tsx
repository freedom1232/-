import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Route } from '../lib/useHashRoute';
import { initBackdrop } from './experience';

const WATERMARK: Record<Exclude<Route, 'home'>, { en: string; zh: string; idx: string }> = {
  configure: { en: 'CONFIGURE', zh: '配置分析', idx: '01' },
  workbench: { en: 'WORKBENCH', zh: '工作台', idx: '02' },
  report: { en: 'REPORT', zh: '可溯源报告', idx: '03' },
  guide: { en: 'FIELD MANUAL', zh: '使用指南', idx: '04' },
  'case-study': { en: 'CASE FILE', zh: '产品案例', idx: '05' },
};

export default function ExperienceLayer({ route }: { route: Route }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const on = route !== 'home';

  useEffect(() => {
    if (!on || !canvasRef.current) return;
    return initBackdrop(canvasRef.current);
  }, [on]);

  if (!on) return null;
  const mark = WATERMARK[route];

  return createPortal(
    <div className="xp-layer" aria-hidden="true">
      <canvas ref={canvasRef} className="xp-canvas" />
      <div className="xp-grid" />
      <div className="xp-beams" />
      <div className="xp-grain" />
      <div className="xp-vignette" />
      <div className="xp-progress" />
      <div className="xp-watermark">
        <span className="xp-wm-idx">{mark.idx}</span>
        <span className="xp-wm-en">{mark.en}</span>
        <span className="xp-wm-zh">{mark.zh}</span>
      </div>
      <div className="xp-rail">
        <span>COROLLARY / EVIDENCE ENGINE</span>
        <span>ARK-EDITION · 2026</span>
      </div>
    </div>,
    document.body,
  );
}
