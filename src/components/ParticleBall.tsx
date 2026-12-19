import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';

/**
 * A restrained "thinking" particle ball — single-colour grey particles slowly
 * gather and disperse. Rendered with Three.js when WebGL is available; a soft
 * grey orb (CSS) stands in otherwise. No glow, no coloured light.
 */
export default function ParticleBall({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const host = hostRef.current;
    if (!host) return;

    let raf = 0;
    let disposed = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      try {
        const THREE = await import('three');
        if (disposed || !host.isConnected) return;

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const size = Math.max(host.clientWidth || 220, 180);
        renderer.setSize(size, size);
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 20);
        camera.position.z = 3.4;

        const color =
          getComputedStyle(host).getPropertyValue('--particle-color').trim() || '#b9b4ad';

        const count = 340;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          const radius = 0.35 + Math.random() * 1.15;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i * 3 + 2] = radius * Math.cos(phi);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({
          color,
          size: 0.032,
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
        });
        const points = new THREE.Points(geometry, material);
        scene.add(points);

        cleanup = () => {
          cancelAnimationFrame(raf);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };

        const start = performance.now();
        const animate = () => {
          if (disposed) return;
          const t = (performance.now() - start) / 1000;
          const breathe = 1 + Math.sin(t * 0.5) * 0.05;
          points.rotation.y = t * 0.12;
          points.rotation.x = Math.sin(t * 0.18) * 0.22;
          points.scale.setScalar(breathe);
          renderer.render(scene, camera);
          raf = requestAnimationFrame(animate);
        };
        animate();
      } catch {
        // WebGL unavailable — the CSS orb below stays visible.
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup?.();
    };
  }, [reduced]);

  return (
    <div
      ref={hostRef}
      className={`particle-ball${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}
