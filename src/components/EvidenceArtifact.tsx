import { useEffect, useRef, useState } from 'react';
import {
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  configSkillOrder,
  skillColors,
  type EvidenceId,
  type ReportId,
} from '../lib/configurator';
import type { InsightType } from '../lib/sample';

type EvidenceArtifactProps = {
  step: number;
  weeks: number[];
  totalWeeks: number;
  totalRows: number;
  datasetKey: string;
  selectedSkills: InsightType[];
  evidenceMode: EvidenceId;
  reportMode: ReportId;
  reducedMotion: boolean;
};

type ArtifactState = {
  step: number;
  weeks: number[];
  selectedSkills: InsightType[];
  evidenceMode: EvidenceId;
  reportMode: ReportId;
  reducedMotion: boolean;
};

type Runtime = {
  setState: (next: ArtifactState) => void;
  dispose: () => void;
};

type CameraView = {
  x: number;
  y: number;
  z: number;
  tilt: number;
};

const CAMERA_VIEWS: CameraView[] = [
  { x: 0, y: 0.16, z: 6.4, tilt: 0.16 },
  { x: 0, y: 0.26, z: 6.2, tilt: 0.06 },
  { x: 0.12, y: 0.08, z: 6.05, tilt: 0.27 },
  { x: 0, y: 0.14, z: 6.6, tilt: 0.1 },
];

// Resolve a design-token CSS custom property to a three.js colour at runtime.
// three.js cannot read `var(--…)` strings, so we read the resolved value from a
// probe element. The palette mirrors the graphite instrument bench: amber marks
// a human selection, cool blue marks the instrument, red marks an anomaly.
function tokenColor(cssVar: string, fallback = '#ffffff'): Color {
  return new Color(tokenValue(cssVar, fallback));
}

function tokenValue(cssVar: string, fallback = '#ffffff'): string {
  let value = fallback;
  try {
    const probe = document.createElement('span');
    probe.style.color = cssVar;
    probe.style.display = 'none';
    document.body.appendChild(probe);
    value = getComputedStyle(probe).color;
    document.body.removeChild(probe);
  } catch {
    // Fall back to a neutral white when the CSSOM is unavailable.
  }
  return value;
}

function palette() {
  return {
    activePoint: tokenColor('var(--color-accent-base)'),
    quietPoint: tokenColor('var(--color-neutral-4)'),
    activeTick: tokenColor('var(--color-accent-base)'),
    quietTick: tokenColor('var(--color-neutral-4)'),
    gold: tokenColor('var(--color-accent-base)'),
    ink: tokenColor('var(--color-cool-base)'),
    ember: tokenColor('var(--color-semantic-bad)'),
    quietNode: tokenColor('var(--color-neutral-4)'),
    neutral: tokenColor('var(--color-neutral-3)'),
  };
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCircle(radius: number) {
  const geometry = new BufferGeometry();
  const positions: number[] = [];
  for (let i = 0; i < 160; i += 1) {
    const angle = (i / 160) * Math.PI * 2;
    positions.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  return geometry;
}

function makePaper() {
  const plane = new PlaneGeometry(0.48, 0.64);
  const edge = new EdgesGeometry(plane);
  return { plane, edge };
}

function disposeScene(scene: Scene, renderer: WebGLRenderer) {
  scene.traverse((object) => {
    const renderable = object as unknown as {
      geometry?: { dispose: () => void };
      material?: { dispose: () => void } | { dispose: () => void }[];
    };
    renderable.geometry?.dispose();
    if (!renderable.material) return;
    const materials = Array.isArray(renderable.material)
      ? renderable.material
      : [renderable.material];
    materials.forEach((material) => material.dispose());
  });
  renderer.dispose();
  renderer.forceContextLoss();
}

function createRuntime(
  host: HTMLDivElement,
  { weekCount, pointsPerWeek }: { weekCount: number; pointsPerWeek: number },
): Runtime | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  const pal = palette();

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(CAMERA_VIEWS[0].x, CAMERA_VIEWS[0].y, CAMERA_VIEWS[0].z);
  camera.lookAt(0, 0, 0);

  scene.add(new AmbientLight(0xffffff, 1.35));
  const keyLight = new DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(3.5, 5, 5);
  scene.add(keyLight);
  const rimLight = new DirectionalLight(pal.ink, 0.9);
  rimLight.position.set(-4, -1.5, 2.5);
  scene.add(rimLight);

  const root = new Group();
  root.rotation.x = CAMERA_VIEWS[0].tilt;
  scene.add(root);

  const spin = new Group();
  root.add(spin);

  const coreGroup = new Group();
  spin.add(coreGroup);

  const coreGeometry = new IcosahedronGeometry(0.6, 1);
  const coreMaterial = new MeshPhysicalMaterial({
    color: pal.neutral,
    transparent: true,
    opacity: 0.22,
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    flatShading: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const coreMesh = new Mesh(coreGeometry, coreMaterial);
  coreGroup.add(coreMesh);

  const coreEdges = new LineSegments(
    new EdgesGeometry(coreGeometry),
    new LineBasicMaterial({ color: pal.gold, transparent: true, opacity: 0.72 }),
  );
  coreGroup.add(coreEdges);

  const gem = new Mesh(
    new IcosahedronGeometry(0.23, 0),
    new MeshStandardMaterial({ color: pal.ink, metalness: 0.3, roughness: 0.2 }),
  );
  coreGroup.add(gem);

  const coreRing = new LineSegments(
    new EdgesGeometry(new IcosahedronGeometry(0.84, 1)),
    new LineBasicMaterial({ color: pal.gold, transparent: true, opacity: 0.24 }),
  );
  spin.add(coreRing);

  const pointsGeometry = new BufferGeometry();
  const pointPositions = new Float32Array(weekCount * pointsPerWeek * 3);
  const pointCurrent = new Float32Array(weekCount * pointsPerWeek * 3);
  const pointTarget = new Float32Array(weekCount * pointsPerWeek * 3);
  const pointWeeks = new Uint16Array(weekCount * pointsPerWeek);
  const random = mulberry32(4317);
  for (let week = 0; week < weekCount; week += 1) {
    const latitude = ((week + 0.5) / weekCount - 0.5) * Math.PI;
    const y = Math.sin(latitude) * 0.97;
    const radius = Math.cos(latitude) * 0.97;
    for (let index = 0; index < pointsPerWeek; index += 1) {
      const pointIndex = week * pointsPerWeek + index;
      const angle =
        (index / pointsPerWeek) * Math.PI * 2 + week * 0.09 + (random() - 0.5) * 0.025;
      const jitter = 0.97 + random() * 0.06;
      pointPositions[pointIndex * 3] = Math.cos(angle) * radius * jitter;
      pointPositions[pointIndex * 3 + 1] = y * (0.97 + random() * 0.05);
      pointPositions[pointIndex * 3 + 2] = Math.sin(angle) * radius * jitter;
      pointWeeks[pointIndex] = week;
    }
  }
  pointsGeometry.setAttribute('position', new BufferAttribute(pointPositions, 3));
  pointsGeometry.setAttribute('color', new BufferAttribute(pointCurrent, 3));
  const pointsMaterial = new PointsMaterial({
    size: 0.03,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const points = new Points(pointsGeometry, pointsMaterial);
  spin.add(points);

  const weekRingGroup = new Group();
  spin.add(weekRingGroup);
  const weekRing = new LineLoop(
    makeCircle(1.3),
    new LineBasicMaterial({ color: pal.gold, transparent: true, opacity: 0.26 }),
  );
  weekRingGroup.add(weekRing);

  const tickGeometry = new BoxGeometry(0.04, 0.17, 0.04);
  const ticks = Array.from({ length: weekCount }, (_, index) => {
    const angle = ((index + 0.5) / weekCount) * Math.PI * 2 + Math.PI / 2;
    const material = new MeshBasicMaterial({ color: pal.quietTick, transparent: true, opacity: 0.55 });
    const tick = new Mesh(tickGeometry, material);
    tick.position.set(Math.cos(angle) * 1.3, 0, Math.sin(angle) * 1.3);
    tick.rotation.z = 0;
    weekRingGroup.add(tick);
    return {
      mesh: tick,
      material,
      targetColor: pal.quietTick.clone(),
      targetScale: 0.5,
    };
  });

  const shells = [1.02, 1.14, 1.26].map((radius, index) => {
    const material = new LineBasicMaterial({ color: index === 2 ? pal.ember : pal.ink, transparent: true, opacity: 0 });
    const shell = new LineSegments(
      new EdgesGeometry(new IcosahedronGeometry(radius, 0)),
      material,
    );
    spin.add(shell);
    return { mesh: shell, material, targetOpacity: 0, targetColor: index === 2 ? pal.ember.clone() : pal.ink.clone() };
  });

  const skillNodes = configSkillOrder.map((skillId, index) => {
    const color = tokenColor(skillColors[skillId].css);
    const angle = (index / configSkillOrder.length) * Math.PI * 2 + Math.PI / 2;
    const material = new MeshStandardMaterial({
      color,
      roughness: 0.32,
      metalness: 0.12,
      transparent: true,
      opacity: 0.85,
    });
    const node = new Mesh(new SphereGeometry(0.085, 20, 20), material);
    node.position.set(Math.cos(angle) * 1.48, 0, Math.sin(angle) * 1.48);
    spin.add(node);
    return {
      mesh: node,
      material,
      baseColor: color.clone(),
      targetColor: color.clone(),
      targetScale: 1,
      targetOpacity: 1,
    };
  });

  const paperGeometry = makePaper();
  const paperCanvas = document.createElement('canvas');
  paperCanvas.width = 256;
  paperCanvas.height = 342;
  const paperContext = paperCanvas.getContext('2d');
  if (paperContext) {
    paperContext.fillStyle = tokenValue('var(--color-surface-panel)');
    paperContext.fillRect(0, 0, 256, 342);
    paperContext.fillStyle = tokenValue('var(--color-accent-base)');
    paperContext.fillRect(28, 38, 44, 3);
    paperContext.fillStyle = tokenValue('var(--color-cool-base)');
    paperContext.fillRect(28, 62, 154, 7);
    paperContext.fillRect(28, 77, 110, 7);
    paperContext.fillStyle = tokenValue('var(--color-fg-tertiary)');
    for (let line = 0; line < 7; line += 1) {
      paperContext.fillRect(28, 108 + line * 21, line % 3 === 2 ? 124 : 190, 2);
    }
    paperContext.fillRect(28, 268, 190, 1);
    paperContext.fillRect(28, 282, 96, 2);
  }
  const paperTexture = new CanvasTexture(paperCanvas);
  paperTexture.colorSpace = SRGBColorSpace;
  const paperGroup = new Group();
  paperGroup.position.set(1.05, 0.78, 0.84);
  paperGroup.rotation.set(-0.15, -0.32, 0.02);
  root.add(paperGroup);
  const papers = Array.from({ length: 3 }, (_, index) => {
    const material = new MeshBasicMaterial({
      color: 0xffffff,
      map: paperTexture,
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
    });
    const edgeMaterial = new LineBasicMaterial({ color: pal.gold, transparent: true, opacity: 0 });
    const mesh = new Mesh(paperGeometry.plane, material);
    const edge = new LineSegments(paperGeometry.edge, edgeMaterial);
    mesh.position.set(index * 0.07, index * 0.075, index * 0.06);
    edge.position.copy(mesh.position);
    mesh.scale.setScalar(0.8);
    edge.scale.setScalar(0.8);
    paperGroup.add(mesh, edge);
    return {
      mesh,
      edge,
      material,
      edgeMaterial,
      targetOpacity: 0,
      targetScale: 0.8,
    };
  });

  let state: ArtifactState = {
    step: 0,
    weeks: Array.from({ length: weekCount }, (_, index) => index),
    selectedSkills: [...configSkillOrder],
    evidenceMode: 'full',
    reportMode: 'full',
    reducedMotion: false,
  };
  let cameraTarget = { ...CAMERA_VIEWS[0] };
  let tiltTarget = CAMERA_VIEWS[0].tilt;
  let pulse = 0;
  let visible = true;
  let needsSnap = false;
  let raf = 0;
  let last = performance.now();
  let inspectedVisible = true;
  const pointColorAttribute = pointsGeometry.getAttribute('color') as BufferAttribute;

  const updatePointTargets = () => {
    const weekSet = new Set(state.weeks);
    for (let i = 0; i < pointWeeks.length; i += 1) {
      const active = weekSet.has(pointWeeks[i]);
      const color = active ? pal.activePoint : pal.quietPoint;
      pointTarget[i * 3] = color.r;
      pointTarget[i * 3 + 1] = color.g;
      pointTarget[i * 3 + 2] = color.b;
    }
  };

  const updateTargets = () => {
    const weeks = new Set(state.weeks);
    updatePointTargets();

    const windowFocus = state.step === 0 ? 1 : 0.78;
    ticks.forEach((tick, index) => {
      const active = weeks.has(index);
      tick.targetColor.copy(active ? pal.activeTick : pal.quietTick);
      tick.targetScale = (active ? 1 : 0.5) * windowFocus;
    });

    const skillFocus = state.step === 1 ? 1.12 : state.step === 0 ? 0.84 : 0.68;
    skillNodes.forEach((node, index) => {
      const active = state.selectedSkills.includes(configSkillOrder[index]);
      node.targetColor.copy(active ? node.baseColor : pal.quietNode);
      node.targetScale = active ? skillFocus : 0.38;
      node.targetOpacity = active ? 1 : 0.28;
    });

    const evidenceFocus = state.step === 2 ? 1 : 0.34;
    const baseShellOpacity =
      state.evidenceMode === 'headline' ? [0.3, 0, 0] : [0.26, 0.2, 0.16];
    shells.forEach((shell, index) => {
      shell.targetOpacity = baseShellOpacity[index] * evidenceFocus;
      shell.targetColor.copy(
        state.evidenceMode === 'caveat' && index === 2 ? pal.ember : pal.ink,
      );
    });

    const paperCount =
      state.step === 3
        ? state.reportMode === 'memo'
          ? 1
          : state.reportMode === 'brief'
            ? 2
            : 3
        : 0;
    papers.forEach((paper, index) => {
      const active = index < paperCount;
      paper.targetOpacity = active ? 1 : 0;
      paper.targetScale = active ? 1 : 0.78;
    });

    const view = CAMERA_VIEWS[state.step] ?? CAMERA_VIEWS[0];
    cameraTarget = { ...view };
    tiltTarget = view.tilt;
    pulse = 1;
  };

  const snap = () => {
    pointCurrent.set(pointTarget);
    pointColorAttribute.needsUpdate = true;
    ticks.forEach((tick) => {
      tick.material.color.copy(tick.targetColor);
      tick.material.opacity = 0.8;
      tick.mesh.scale.setScalar(tick.targetScale);
    });
    skillNodes.forEach((node) => {
      node.material.color.copy(node.targetColor);
      node.material.opacity = node.targetOpacity;
      node.mesh.scale.setScalar(node.targetScale);
    });
    shells.forEach((shell) => {
      shell.material.opacity = shell.targetOpacity;
      shell.material.color.copy(shell.targetColor);
    });
    papers.forEach((paper) => {
      paper.material.opacity = paper.targetOpacity;
      paper.edgeMaterial.opacity = paper.targetOpacity * 0.55;
      paper.mesh.scale.setScalar(paper.targetScale);
      paper.edge.scale.setScalar(paper.targetScale);
    });
    const view = CAMERA_VIEWS[state.step] ?? CAMERA_VIEWS[0];
    camera.position.set(view.x, view.y, view.z);
    camera.lookAt(0, 0, 0);
    root.rotation.x = view.tilt;
    if (state.reducedMotion) {
      spin.rotation.y = 0.35 + state.step * 0.08;
    }
    coreGroup.scale.setScalar(1);
    root.scale.setScalar(1);
    pulse = 0;
  };

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const setState = (next: ArtifactState) => {
    const stepChanged = next.step !== state.step;
    state = next;
    updateTargets();
    if (stepChanged || next.reducedMotion) {
      needsSnap = true;
    }
    if (next.reducedMotion) {
      snap();
      renderer.render(scene, camera);
    }
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const delta = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!visible || !inspectedVisible) return;

    if (state.reducedMotion) {
      if (needsSnap) {
        snap();
        renderer.render(scene, camera);
        needsSnap = false;
      }
      return;
    }

    spin.rotation.y += delta * 0.055;
    spin.rotation.x = Math.sin(now * 0.00016) * 0.035;

    const factor = 1 - Math.exp(-delta * 5.5);
    const cameraFactor = 1 - Math.exp(-delta * 3.4);
    const color = pointColorAttribute.array as Float32Array;
    for (let i = 0; i < color.length; i += 1) {
      color[i] += (pointTarget[i] - color[i]) * factor;
    }
    pointColorAttribute.needsUpdate = true;

    ticks.forEach((tick) => {
      tick.material.color.lerp(tick.targetColor, factor);
      tick.material.opacity += (0.8 - tick.material.opacity) * factor;
      const scale = tick.mesh.scale.x + (tick.targetScale - tick.mesh.scale.x) * factor;
      tick.mesh.scale.setScalar(scale);
    });
    skillNodes.forEach((node) => {
      node.material.color.lerp(node.targetColor, factor);
      node.material.opacity += (node.targetOpacity - node.material.opacity) * factor;
      const scale = node.mesh.scale.x + (node.targetScale - node.mesh.scale.x) * factor;
      node.mesh.scale.setScalar(scale);
    });
    shells.forEach((shell) => {
      shell.material.color.lerp(shell.targetColor, factor);
      shell.material.opacity += (shell.targetOpacity - shell.material.opacity) * factor;
    });
    papers.forEach((paper) => {
      paper.material.opacity += (paper.targetOpacity - paper.material.opacity) * factor;
      paper.edgeMaterial.opacity +=
        (paper.targetOpacity * 0.55 - paper.edgeMaterial.opacity) * factor;
      const scale = paper.mesh.scale.x + (paper.targetScale - paper.mesh.scale.x) * factor;
      paper.mesh.scale.setScalar(scale);
      paper.edge.scale.setScalar(scale);
    });

    camera.position.lerp(new Vector3(cameraTarget.x, cameraTarget.y, cameraTarget.z), cameraFactor);
    camera.lookAt(0, 0, 0);
    root.rotation.x += (tiltTarget - root.rotation.x) * cameraFactor;
    pulse *= Math.exp(-delta * 3.6);
    const pulseScale = 1 + pulse * 0.025;
    root.scale.setScalar(pulseScale);

    renderer.render(scene, camera);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) {
        last = performance.now();
      }
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(host);

  const onVisibilityChange = () => {
    inspectedVisible = document.visibilityState === 'visible';
    if (inspectedVisible) {
      last = performance.now();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  updateTargets();
  raf = requestAnimationFrame(loop);

  return {
    setState,
    dispose: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      disposeScene(scene, renderer);
      paperTexture.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    },
  };
}

export default function EvidenceArtifact({
  step,
  weeks,
  totalWeeks,
  totalRows,
  datasetKey,
  selectedSkills,
  evidenceMode,
  reportMode,
  reducedMotion,
}: EvidenceArtifactProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<Runtime | null>(null);
  const [failed, setFailed] = useState(false);
  const weekKey = weeks.join(',');
  const skillKey = [...selectedSkills].sort().join(',');
  const safeWeekCount = Math.max(1, totalWeeks);
  const pointsPerWeek = Math.max(
    24,
    Math.min(
      96,
      Math.round(totalRows / safeWeekCount),
      Math.floor(2400 / safeWeekCount),
    ),
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const runtime = createRuntime(host, {
      weekCount: safeWeekCount,
      pointsPerWeek,
    });
    if (!runtime) {
      setFailed(true);
      return undefined;
    }
    runtimeRef.current = runtime;
    setFailed(false);
    return () => {
      runtime.dispose();
      runtimeRef.current = null;
    };
  }, [datasetKey, pointsPerWeek, safeWeekCount]);

  useEffect(() => {
    runtimeRef.current?.setState({
      step,
      weeks,
      selectedSkills,
      evidenceMode,
      reportMode,
      reducedMotion,
    });
  }, [datasetKey, evidenceMode, pointsPerWeek, reducedMotion, reportMode, safeWeekCount, skillKey, step, weekKey]);

  return (
    <div className="cf-artifact-host" ref={hostRef} aria-hidden="true">
      {failed && <div className="cf-artifact-fallback" />}
    </div>
  );
}
