import { useEffect, useState } from 'react';
import HeroPetals from './HeroPetals';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import skyImage from '../assets/hero-sky.jpg';
import '../styles/daylight.css';

const noop = () => {};

export default function Daylight() {
  const reducedMotion = usePrefersReducedMotion();
  const [ambientDispersed, setAmbientDispersed] = useState(false);

  useEffect(() => {
    const onScatter = (event: Event) => {
      setAmbientDispersed(Boolean((event as CustomEvent<boolean>).detail));
    };
    window.addEventListener('corollary:petal-scatter', onScatter);
    return () => window.removeEventListener('corollary:petal-scatter', onScatter);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let settle = 0;

    const smoothstep = (edge0: number, edge1: number, value: number) => {
      const x = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
      return x * x * (3 - 2 * x);
    };

    const clockPoint = (hour: number) => {
      const radians = (hour * 30 * Math.PI) / 180;
      return {
        x: 50 + Math.sin(radians) * 42,
        y: 50 - Math.cos(radians) * 44,
      };
    };

    const write = () => {
      frame = 0;
      const max = Math.max(1, root.scrollHeight - window.innerHeight);
      const night = Math.min(1, Math.max(0, window.scrollY / max));
      root.style.setProperty('--sky-night', night.toFixed(4));
      const textRange = Math.min(1, Math.max(0, (night - 0.57) / 0.09));
      const textNight = textRange * textRange * (3 - 2 * textRange);
      root.style.setProperty('--sky-text-night', textNight.toFixed(4));

      const ease = night * night * (3 - 2 * night);
      const dusk = Math.pow(Math.sin(Math.PI * night), 0.9);
      const sun = clockPoint(2 + night * 3);
      const moon = clockPoint(8 + night);
      const hero = document.querySelector<HTMLElement>('.hero');
      const ambient = hero
        ? smoothstep(0.35, 0.9, window.scrollY / Math.max(1, hero.offsetHeight))
        : 1;

      root.style.setProperty('--sky-dusk', dusk.toFixed(4));
      root.style.setProperty('--sky-stars', smoothstep(0.54, 0.96, night).toFixed(4));
      root.style.setProperty('--sky-ambient', ambient.toFixed(4));
      root.style.setProperty('--sun-x', `${sun.x.toFixed(3)}%`);
      root.style.setProperty('--sun-y', `${sun.y.toFixed(3)}%`);
      root.style.setProperty('--sun-opacity', (1 - smoothstep(0.82, 1, night)).toFixed(4));
      root.style.setProperty('--sun-scale', (1 + dusk * 0.16).toFixed(4));
      root.style.setProperty('--moon-x', `${moon.x.toFixed(3)}%`);
      root.style.setProperty('--moon-y', `${moon.y.toFixed(3)}%`);
      root.style.setProperty('--moon-opacity', smoothstep(0.22, 0.76, night).toFixed(4));
      root.style.setProperty('--sky-cloud-x', `${(-6 * ease).toFixed(3)}%`);
      root.style.setProperty('--sky-cloud-y', `${(-4 * ease).toFixed(3)}%`);
      root.style.setProperty('--sky-cloud-scale', (1 + 0.16 * ease).toFixed(4));
    };

    const request = () => {
      if (frame) return;
      frame = requestAnimationFrame(write);
    };

    const onHashChange = () => {
      request();
      window.clearTimeout(settle);
      settle = window.setTimeout(request, 120);
    };

    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(request);

    request();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('hashchange', onHashChange);
    observer?.observe(root);
    settle = window.setTimeout(request, 200);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      window.removeEventListener('hashchange', onHashChange);
      observer?.disconnect();
    };
  }, []);

  return (
    <div className="daylight" aria-hidden="true">
      <img
        className="daylight-sky"
        src={skyImage}
        alt=""
        draggable={false}
      />
      <div className="daylight-sunwash" />
      <div className="daylight-mist" />
      <div className="daylight-night sky-night" />
      <div className="daylight-dusk sky-dusk" />
      <div className="daylight-stars sky-stars" />
      <div className="daylight-sun sky-sun" />
      <div className="daylight-moon sky-moon" />
      <HeroPetals
        dispersed={ambientDispersed}
        reducedMotion={reducedMotion}
        onReady={noop}
        ambient
      />
      <div className="daylight-grain" />
    </div>
  );
}
