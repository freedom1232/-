import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Motion engine for the macOS light water-glass direction. Everything here is a
 * progressive enhancement: content is visible by default and only animates when
 * motion is allowed. Returned cleanup reverses all listeners and tweens.
 */
export function initMotion(root: ParentNode = document): () => void {
  const cleanups: Array<() => void> = [];
  if (prefersReduced()) return () => {};

  // 1. Frosted nav — transparent while at the top, glass once scrolled.
  const navs = Array.from(root.querySelectorAll<HTMLElement>('.glass-nav'));
  if (navs.length > 0) {
    const onScroll = () => {
      const scrolled = window.scrollY > 8;
      for (const nav of navs) nav.classList.toggle('is-scrolled', scrolled);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener('scroll', onScroll));
  }

  // 2. Scroll flex-focus — a block drifts in from blur(4px) + opacity 0.
  const revealEls = Array.from(root.querySelectorAll<HTMLElement>('.reveal'));
  if (revealEls.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (!entry.isIntersecting) continue;
          el.classList.remove('is-pending');
          el.classList.add('is-in');
          observer.unobserve(el);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    const viewportBottom = window.innerHeight;
    for (const el of revealEls) {
      const belowFold = el.getBoundingClientRect().top > viewportBottom * 0.92;
      el.classList.add(belowFold ? 'is-pending' : 'is-in');
      observer.observe(el);
    }
    cleanups.push(() => observer.disconnect());
  }

  // 3. Multi-layer parallax — layers drift at data-speed while the scene scrolls.
  const scenes = Array.from(root.querySelectorAll<HTMLElement>('.parallax-scene'));
  for (const scene of scenes) {
    const layers = Array.from(scene.querySelectorAll<HTMLElement>('.parallax-layer'));
    for (const layer of layers) {
      const speed = Number(layer.dataset.speed ?? 0);
      const trigger = ScrollTrigger.create({
        trigger: scene,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          const offset = (self.progress - 0.5) * speed * 60;
          layer.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
        },
      });
      cleanups.push(() => trigger.kill());
    }
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
