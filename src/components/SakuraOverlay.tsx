import HeroPetals from './HeroPetals';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';

/** A light, front-of-page petal layer so the sakura is visible over glass panels. */
export default function SakuraOverlay() {
  const reducedMotion = usePrefersReducedMotion();
  return (
    <div className="sakura-overlay" aria-hidden="true">
      <HeroPetals dispersed={false} reducedMotion={reducedMotion} onReady={() => {}} ambient />
    </div>
  );
}
