import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import vortexURL from '../assets/northline/goose-vortex.glb?url';
import gooseURL from '../assets/northline/goose-low.glb?url';
import buntingURL from '../assets/northline/bunting.glb?url';
import owlURL from '../assets/northline/owl.glb?url';

const TAU = Math.PI * 2;
const rand = THREE.MathUtils.randFloat;
const unit = () => Math.random();
const fract = (n: number) => n - Math.floor(n);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const reveal = (p: number, s: number) => .5 - .5 * Math.cos(Math.PI * clamp((p - s) / .08));
const up = new THREE.Vector3(0, 1, 0);
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const path = (pts: number[][], loop = false) => new THREE.CatmullRomCurve3(pts.map(([x,y,z]) => vec(x,y,z)), loop, 'centripetal');
type Step = (time: number, camPath: number, aspect: number, origin: THREE.Vector2) => void;

async function readModel(loader: GLTFLoader, url: string, owl = false) {
  const { scene } = await loader.loadAsync(url);
  scene.updateMatrixWorld(true);
  const mesh = scene.getObjectByProperty('isMesh', true) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  const geometry = mesh.geometry;
  // Interleaved and normalized integer positions, normals and UVs must be decoded before transforming.
  for (const name of Object.keys(geometry.attributes)) {
    const attr = geometry.getAttribute(name);
    const values = new Float32Array(attr.count * attr.itemSize);
    for (let i = 0; i < attr.count; i++) {
      for (let c = 0; c < attr.itemSize; c++) values[i * attr.itemSize + c] = attr.getComponent(i, c);
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(values, attr.itemSize));
  }
  geometry.applyMatrix4(mesh.matrixWorld);
  if (owl) geometry.rotateX(Math.PI / 2).rotateY(Math.PI / 2);
  geometry.center().computeBoundingBox();
  const k = 1 / geometry.boundingBox!.getSize(vec()).z;
  geometry.scale(k, k, k).computeVertexNormals();
  const map = mesh.material.map;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    map.needsUpdate = true;
  }
  mesh.material.dispose();
  return { geometry, map };
}

type Model = Awaited<ReturnType<typeof readModel>>;
function flock(scene: THREE.Scene, model: Model, count: number, amp: number, freq: number, emissive = 0) {
  // Share immutable vertex buffers, but not the per-flock phases.
  const geo = new THREE.BufferGeometry();
  geo.setIndex(model.geometry.index);
  for (const key of Object.keys(model.geometry.attributes)) geo.setAttribute(key, model.geometry.getAttribute(key));
  const phases = Float32Array.from({ length: count }, () => unit() * 100);
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  const mat = new THREE.MeshLambertMaterial({ map: model.map, side: THREE.DoubleSide, fog: true, emissive });
  const clock = { value: 0 };
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uTime: clock, uFlapAmp: { value: amp }, uFlapFreq: { value: freq } });
    shader.vertexShader = `attribute float aPhase;
      uniform float uTime, uFlapAmp, uFlapFreq;\n` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float wTip = pow(clamp(abs(position.z) / .5, 0., 1.), 1.5);
      float fl = sin(uTime * uFlapFreq * (.85 + .3 * fract(aPhase * .37)) + aPhase);
      transformed.y += uFlapAmp * wTip * fl;
      transformed.z *= 1. - .08 * wTip * max(fl, 0.);`);
  };
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const y = vec(), z = vec(), matrix = new THREE.Matrix4();
  function place(index: number, position: THREE.Vector3, heading: THREE.Vector3, size: number) {
    z.crossVectors(heading, up).normalize();
    y.crossVectors(z, heading);
    matrix.makeBasis(heading, y, z).multiplyScalar(size).setPosition(position);
    matrix.elements[15] = 1;
    mesh.setMatrixAt(index, matrix);
  }
  function update(t: number, alpha = 1) {
    clock.value = t;
    mesh.visible = alpha > 0;
    mat.opacity = alpha;
    mat.depthWrite = alpha > .98;
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, phases, place, update };
}

// The vortex follows a smooth sampled loop instead of evaluating 2,000 splines per frame.
function vortex(scene: THREE.Scene, model: Model, phone: boolean): Step {
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => {
    const a = i * TAU / 8;
    return vec(4.5 * Math.cos(a) - .1145, -6.0547, 4.5 * Math.sin(a));
  }), true, 'catmullrom', .85);
  const samples = 512;
  const points = curve.getSpacedPoints(samples);
  const tangents = points.map((_, i) => curve.getTangentAt(i / samples));
  const size = phone ? 1000 : 2000;
  const birds = flock(scene, model, size, .16, 13, 0x2a2a2e);
  const slots = Array.from({ length: size }, () => ({ start: unit(), speed: Math.max(.5, unit()),
    lateral: rand(-1, 1), dy: rand(-3, 3), along: rand(-1, 1), scale: rand(.3, 1) * .78 }));
  const pos = vec(), x = vec(), side = vec();
  return t => {
    for (let i = 0; i < size; i++) {
      const slot = slots[i];
      const u = fract(slot.start + t * .1 * slot.speed) * samples;
      const n = Math.floor(u);
      x.lerpVectors(tangents[n], tangents[n + 1], u - n).normalize();
      side.crossVectors(x, up).normalize();
      pos.lerpVectors(points[n], points[n + 1], u - n).addScaledVector(side, slot.lateral).addScaledVector(x, slot.along);
      pos.y += slot.dy;
      birds.place(i, pos, x, slot.scale);
    }
    birds.update(t);
  };
}

const moonPaths = [
  [[3.9386,-4.3706,-20.5378],[.2552,-6.0128,-20.299],[-4.2074,-6.1072,-19.7174]],
  [[-4.0513,-3.9438,-18.7252],[-2.2827,-3.2139,-17.2501],[.4138,-4.7276,-13.6991]],
  [[.8226,-3.8194,-13.3795],[3.2274,-3.8977,-15.9616],[4.6625,-5.4632,-18.9568]],
];
const dawnPaths = [
  [[-62.4246,34.883,36.2124],[-41.4013,41.6774,6.9572],[-6.7597,39.4798,35.2546],[-34.7444,34.8221,64.1752]],
  [[-2.5218,45.2605,90.0159],[27.4012,49.1621,48.127],[76.134,47.9214,88.2157],[36.516,47.6197,129.3197]],
];
function flight(scene: THREE.Scene, model: Model, points: number[][], index: number, formation: boolean): Step {
  const curve = path(points, formation);
  const count = formation ? 11 : 50;
  const birds = flock(scene, model, count, .14, formation ? 10 : 11);
  const period = formation ? rand(55, 70) : rand(16, 22);
  const slots = Array.from({ length: count }, (_, i) => {
    const rank = Math.ceil(i / 2);
    return formation ? { lateral: rank * (i % 2 ? 1.6 : -1.6), along: -rank * 1.5, dy: 0, jitter: 0, scale: 1.55 }
      : { lateral: rand(-.5,.5), along: rand(-.6,.6), dy: rand(-.35,.35), jitter: rand(-.06,.06), scale: rand(.22,.34) };
  });
  const pos = vec(), x = vec(), side = vec(), binormal = vec();
  return t => {
    const base = fract(t / period + index * (formation ? .5 : .33));
    for (let i = 0; i < count; i++) {
      const slot = slots[i];
      const u = fract(base + slot.jitter);
      curve.getPointAt(u, pos);
      curve.getTangentAt(u, x);
      side.crossVectors(x, up).normalize();
      binormal.crossVectors(side, x);
      pos.addScaledVector(side, slot.lateral).addScaledVector(binormal, slot.dy).addScaledVector(x, slot.along);
      const fade = formation ? 1 : Math.max(.00001, clamp(Math.min(u, 1 - u) / .08));
      birds.place(i, pos, x, slot.scale * fade);
    }
    birds.update(t);
  };
}

function particles(scene: THREE.Scene, count: number, bounds: number[], sizes: number[], opacity: number,
  softness = .6, fall = 0, wrap = bounds[2] - bounds[1], onset = -1): Step {
  const [x, yMin, yMax, zMin, zMax] = bounds;
  const geometry = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    p[i * 3] = rand(-x, x);
    p[i * 3 + 1] = rand(yMin, yMax);
    p[i * 3 + 2] = rand(zMin, zMax);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(Float32Array.from({length: count}, () => rand(sizes[0], sizes[1])), 1));
  geometry.setAttribute('aRand', new THREE.BufferAttribute(Float32Array.from({length: count}, unit), 1));
  const uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSize: {value: 1}, uTime: {value: 0},
    uOpacity: {value: opacity}, uFall: {value: fall}, uSoft: {value: softness}, uFloor: {value: yMin}, uWrap: {value: wrap} };
  const material = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    vertexShader: `
      #include <fog_pars_vertex>
      attribute float aSize, aRand;
      uniform float uTime, uSize, uFall, uFloor, uWrap;
      void main() {
        vec3 p = position;
        if (uFall > 0.) {
          float layer = floor((p.y-uFloor)/uWrap);
          p.y = uFloor + layer*uWrap + mod(p.y-uFloor - uTime*uFall*(.4+.6*aRand),uWrap);
          p.x += sin(uTime*.3+aRand*6.2831853)*.25*uFall;
        }
        vec4 mvPosition = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = uSize * aSize / max(.001,-mvPosition.z);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform float uSoft, uOpacity;
      void main() {
        float a = 1. - smoothstep(1.-uSoft,1.,length(gl_PointCoord-.5)*2.);
        gl_FragColor = vec4(1.,1.,1.,a*uOpacity);
        #include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.a *= 1.-fogFactor;
        #endif
      }`,
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  cloud.onBeforeRender = (renderer, _scene, camera) => {
    uniforms.uSize.value = (renderer.getRenderTarget()?.height ?? renderer.domElement.height) * .5;
    uniforms.uOpacity.value = fall === 1.2 && camera.position.y < -2 ? 0 : opacity * alpha;
  };
  let alpha = 1;
  scene.add(cloud);
  return (t, progress) => {
    uniforms.uTime.value = t;
    alpha = onset < 0 ? 1 : reveal(progress, onset);
    cloud.visible = alpha > 0;
  };
}

// Exported xyz and uniform scale; a group shares one rotation quaternion.
const owls = [
  [.2293,-5.782,.121,.1302],[-2.4474,-4.9895,-1.0082,.1053],[-4.0729,-7.0073,-.5384,.1165],
  [.0943,-7.2004,-1.3249,.1216],[-2.7921,-6.1997,-2.9492,.1165],[-5.4375,-5.3861,-.6226,.1053],
  [-.2489,-5.3505,-2.7199,.07],[.9414,-4.1919,-1.9893,.07],[-2.8148,-7.8463,-2.4112,.1165],
  [1.0631,-6.0137,-1.8668,.1216],[-2.2466,-5.405,.8027,.0577],
];
const buntings = [
  [0,-5.7859,24.6423,.2312],[-2.2518,-4.9732,24.6505,.2312],[.8212,-6.878,22.9805,.2312],[-2.2213,-6.8306,23.4943,.2069],
  [3.6298,-5.9894,28.446,.2106],[1.1569,-4.2863,28.9657,.316],[3.8022,-6.7705,27.2957,.1524],[6.5491,-4.5357,30.8806,.2067],
  [1.5946,-6.4361,27.7526,.2312],[2.4595,-4.2909,25.8272,.2312],[-2.5749,-6.195,27.4209,.2312],[-4.9109,-5.4137,28.3336,.1828],
  [-1.3317,-3.9771,27.0224,.1971],[-1.4299,-7.7107,29.5103,.2016],[-4.9688,-6.5413,27.1204,.2696],[-5.171,-4.834,24.7626,.2312],
  [-1.774,-8.2432,25.9394,.2312],[-4.663,-6.7618,23.5495,.2312],[1.3503,-5.3962,22.9211,.1732],[-2.7071,-7.0425,20.9801,.1381],
  [-.0917,-4.2971,21.3226,.2312],[-2.261,-4.2971,22.2908,.2312],[4.0247,-6.1294,25.0441,.2312],[2.059,-7.1834,21.8016,.1624],
  [1.1007,-3.5457,25.981,.2312],[-4.3559,-5.926,21.8712,.2312],[-2.4112,-5.2812,30.1083,.1832],[2.0823,-5.2812,31.4068,.2312],
  [4.218,-5.2812,31.3556,.1867],[4.6426,-5.0472,23.7933,.2312],[-.44,-8.5672,22.3821,.2312],[3.1051,-6.5197,21.4927,.2312],
  [4.0544,-3.6935,22.8033,.2312],[2.6659,-4.5139,22.3837,.2312],[-3.4825,-8.5197,22.8959,.2312],[2.541,-8.4596,26.6973,.2312],
  [-2.6912,-9.3999,28.9119,.2312],[-3.0352,-9.9323,25.341,.2312],[-5.9242,-8.4509,22.9511,.2312],[-3.9683,-8.7316,20.3817,.2312],
  [2.5278,-8.4619,23.711,.2312],[3.9361,-7.9837,23.4021,.2312],[5.6959,-6.9469,29.3327,.3211],[6.2892,-8.1672,27.7917,.2312],
  [5.486,-5.2337,26.9607,.2312],[6.1611,-7.1331,25.9465,.2312],[-1.9691,-3.5924,19.966,.2312],[-5.1783,-4.2725,20.0227,.2312],
];
const geese = [
  [.1138,-5.7676,12.7738,1.9212],[1.4285,-4.6984,12.6585,1.9212],[-1.0139,-4.7221,13.216,1.9212],[-.6342,-7.1794,11.3642,1.6552],
  [3.4916,-5.6152,15.1383,1.7686],[1.7018,-5.2768,15.1899,1.6598],[1.6132,-6.4381,13.9864,1.8559],[-.7057,-6.598,14.9674,1.9212],
  [-2.8856,-5.6877,14.9336,1.3729],[-3.43,-6.4319,13.5592,1.9212],[.0739,-3.7788,16.3381,1.7491],[1.6777,-4.7223,9.3552,1.6867],
  [-4.1761,-4.2918,11.9982,1.9212],[-2.3848,-5.2006,10.2251,1.9212],[2.9686,-5.0278,11.6784,2.2222],[3.0857,-6.671,12.7267,1.8673],
  [.5983,-7.6241,10.5265,1.8043],[-3.5056,-7.1185,12.4202,1.9212],[-.9026,-4.0141,9.7944,1.2101],[-1.5319,-7.6983,8.4687,1.9212],
  [1.4491,-7.0915,11.5896,1.0193],[4.4543,-4.4849,13.3211,1.236],[6.0889,-5.6562,15.8013,1.9212],[4.5452,-5.0559,15.8529,1.4639],
  [4.4719,-6.1775,14.6494,2.1843],[5.5659,-5.0687,12.3415,1.9212],[5.8308,-6.2035,13.3897,1.9212],[3.1702,-7.6922,11.1896,2.3304],
  [4.1145,-7.1099,12.2527,1.4928],[-.1559,-2.8256,12.0241,1.9778],[-2.771,-3.6005,12.4697,1.9212],[-.3495,-2.7697,8.6877,1.9212],
  [-4.1671,-2.9474,11.3307,1.9212],[-4.2725,-4.0501,9.5577,1.4424],[2.029,-3.4754,11.061,1.9212],[-1.9834,-3.3317,9.1262,1.9212],
  [1.0502,-3.0854,14.2267,1.9212],[6.4394,-3.3154,15.6416,1.9212],[4.1768,-2.9055,16.1204,1.9212], [5.8729,-3.4915,12.3384,1.9212],
  [1.9681,-1.4229,14.9813,1.9212],[-.9095,-3.543,13.6395,2.1978],[7.6325,-3.7812,14.6616,1.9212],[4.3715,-3.019,12.8502,1.4155],
  [9.0366,-3.3564,16.3047,1.9212],[-5.8058,-5.7817,14.9336,1.9212],[-5.9095,-6.9551,13.559,1.5371],[-3.8026,-5.448,8.2707,1.9212],
  [-3.7761,-7.9437,11.44,1.6547],[-4.8839,-7.1854,8.9016,1.443],[.4452,-8.0283,8.9016,1.9212],[3.1838,-7.8373,8.9016,1.9212],
  [3.8984,-2.813,11.061,1.9212],[6.0081,-7.4162,12.2527,1.9212],[-4.1876,-8.1582,8.4687,1.9212],[-6.6309,-6.2076,10.9143,1.9212],
];

function flyby(scene: THREE.Scene, model: Model, slots: number[][], size: number, amp: number,
  frequency: number, glide: number, start: number, reverse: boolean): Step {
  const birds = flock(scene, model, slots.length, amp, frequency);
  birds.mesh.material.transparent = true;
  birds.mesh.material.forceSinglePass = true;
  const q = reverse ? new THREE.Quaternion(0,-.866,0,.5) : new THREE.Quaternion(0,.5,0,.866);
  if (reverse) q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI));
  const direction = vec(1,0,0).applyQuaternion(q.normalize());
  const pos = vec();
  return (t, p) => {
    const alpha = reveal(p, start);
    birds.update(t, alpha);
    if (!alpha) return;
    for (let i = 0; i < slots.length; i++) {
      const [x, y, z, k] = slots[i];
      const phase = birds.phases[i];
      pos.set(x, y + Math.sin(t * .6 + phase * 2) * glide * .4, z).addScaledVector(direction, Math.sin(t * .35 + phase) * glide);
      birds.place(i, pos, direction, size * k);
    }
  };
}

function crystals(scene: THREE.Scene, sheet: THREE.Texture): Step {
  const maps = Array.from({ length: 4 }, (_, i) => {
    const map = sheet.clone();
    map.repeat.set(.5, .5);
    map.offset.set((i % 2) * .5, Math.floor(i / 2) * .5);
    map.needsUpdate = true;
    return map;
  });
  function sprite(i: number, scale: number) {
    const material = new THREE.SpriteMaterial({ map: maps[i % 4], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const s = new THREE.Sprite(material);
    s.scale.setScalar(scale);
    scene.add(s);
    return s;
  }
  sprite(0, 2.6).position.set(0,-6,39.6839);
  const lens = sprite(1, 1.9);
  const flakes = Array.from({ length: 46 }, (_, i) => {
    const s = sprite(i, rand(.2,.75));
    const z = rand(30,80), a = unit() * TAU, r = rand(.9,4.5) * (z - 22) / 25;
    const y = -6 + Math.sin(a) * r * .7;
    s.position.set(Math.cos(a) * r, y, z);
    return { s, y, a, spin: rand(-.15,.15) };
  });
  return (t, _p, aspect, origin) => {
    const hh = 9 * 50 / Math.max(aspect, 1) / 80;
    lens.position.set(-(origin.x * 2 - 1) * hh * aspect, -6 + (origin.y * 2 - 1) * hh, 55.1432 + 9);
    for (const { s, y, a, spin } of flakes) {
      s.material.rotation = a + t * spin;
      s.position.y = y + .055 * Math.sin(t * .5 + a);
    }
  };
}

function wind(scene: THREE.Scene): Step {
  const vertices: number[] = [];
  for (let i = 0; i < 130; i++) {
    const x = rand(-8,8), y = rand(-12,0), z = rand(-6,62);
    vertices.push(x,y,z, x,y,z + rand(1.5,5));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xd3d5db, transparent: true, depthWrite: false }));
  scene.add(lines);
  return (t, p) => {
    lines.position.z = -(t * .8 % 8);
    lines.material.opacity = .12 * reveal(p, .37);
    lines.visible = lines.material.opacity > 0;
  };
}

export async function addWildlife(scenes: THREE.Scene[], sheet: THREE.Texture, phone: boolean) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [low, goose, bunting, owl] = await Promise.all([
    readModel(loader, vortexURL), readModel(loader, gooseURL), readModel(loader, buntingURL), readModel(loader, owlURL, true),
  ]);
  const [a,b,c,d] = scenes;
  const updates: Step[][] = [
    [vortex(a, low, phone), particles(a, phone ? 1500 : 3000, [10,-16,0,-10,10], [.022,.066], .352)],
    [...moonPaths.map((pts, i) => flight(b, goose, pts, i, false)),
      particles(b, 100, [7,-11,1,-26,-12], [.2,.6], .42,.85,.35,7),
      particles(b, 1200, [10,-12,3,-30,-8], [.015,.04], .35,.5,.5)],
    [...dawnPaths.map((pts, i) => flight(c, goose, pts, i, true)),
      particles(c, phone ? 2500 : 5000, [40,-30,-.5,-40,60], [.02,.07], .5),
      particles(c, phone ? 1250 : 2500, [60,-2,70,-40,80], [.05,.14], .45,.6,1.2,40)],
    [crystals(d, sheet), wind(d), particles(d, 3000, [8,-12,0,-6,62], [.01,.035], .32,.6,0,12,.37),
      flyby(d, bunting, buntings, 1.7,.2,24,.12,.42,true),
      flyby(d, goose, geese, .33,.13,10,.2,.62,false),
      flyby(d, owl, owls, 14,.035,2.2,.25,.78,true)],
  ];
  return (i: number, time: number, camPath: number, aspect: number, origin: THREE.Vector2) => {
    for (const update of updates[i]) update(time, camPath, aspect, origin);
  };
}
