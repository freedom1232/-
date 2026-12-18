import * as THREE from 'three';

// Scene materials write linear RGB. The compositor owns gamma, grain and vignetting.
const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

function shader(body: string, uniforms: Record<string, THREE.IUniform>, options: THREE.ShaderMaterialParameters = {}) {
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec2 vUv;
      uniform float uTime;
      ${body}
    `,
    uniforms,
    fog: false,
    toneMapped: false,
    ...options,
  });
  mat.forceSinglePass = true;
  return mat;
}

function dome(scene: THREE.Scene, radius: number, material: THREE.ShaderMaterial) {
  material.side = THREE.BackSide;
  material.depthWrite = false;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), material);
  sphere.renderOrder = material.transparent ? -90 : -100;
  sphere.frustumCulled = false;
  scene.add(sphere);
  return sphere;
}

function gradient(scene: THREE.Scene, top: number, mid: number, bottom: number, glow: number, x: number, y: number, power: number) {
  return dome(scene, 900, shader(/* glsl */ `
    uniform vec3 uTop, uMid, uBottom, uGlow, uAxis;
    uniform float uPower;
    void main() {
      vec3 dir = normalize(vWorld - cameraPosition);
      vec3 col = mix(uMid, uTop, smoothstep(0., .8, dir.y));
      col = mix(col, uBottom, smoothstep(0., .6, -dir.y));
      col += uGlow * pow(max(dot(dir, uAxis), 0.), uPower);
      gl_FragColor = vec4(col, 1.);
    }
  `, {
    uTop: { value: new THREE.Color(top) }, uMid: { value: new THREE.Color(mid) },
    uBottom: { value: new THREE.Color(bottom) }, uGlow: { value: new THREE.Color(glow) },
    uAxis: { value: new THREE.Vector3(x, y, 1).normalize() }, uPower: { value: power },
  }));
}

function light(scene: THREE.Scene, color: number, intensity: number, x: number, y: number, z: number) {
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.position.set(x, y, z);
  scene.add(sun);
}

function additive(scene: THREE.Scene, width: number, height: number, body: string, uniforms: Record<string, THREE.IUniform>) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), shader(body, uniforms, {
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  plane.renderOrder = -10;
  scene.add(plane);
  return plane;
}

// Sample the same view-dependent horizon for the sky, the ice reflection and the distant lake.
const dawnShader = /* glsl */ `
  uniform sampler2D uDawn;
  uniform float uSun;
  uniform vec3 uSunDir;
  vec3 domeCol(vec3 dir, float sunK) {
    float el = asin(clamp(dir.y, -1., 1.));
    float az = atan(dir.x, dir.z);
    float v = clamp((el - radians(-6.)) / radians(34.), 0., 1.);
    float u = .5 + az / 2.3;
    u = .15 + abs(fract(u * .5) * 2. - 1.) * .7;
    vec3 img = texture2D(uDawn, vec2(u, mix(.6, .95, v))).rgb;
    img = mix(img, vec3(.3, .29, .31), smoothstep(radians(24.), radians(55.), el));
    float s = clamp(dot(dir, uSunDir), 0., 1.);
    float glow = pow(s, 900.) * 1.6 * sunK + pow(s, 60.) * .25 + pow(s, 8.) * .1;
    img += vec3(1., .97, .92) * glow * mix(.55, 1., uSun);
    return img * mix(.78, 1., uSun);
  }
`;

export function addWorld(scenes: THREE.Scene[], sky: THREE.Texture, moon: THREE.Texture, dawn: THREE.Texture) {
  const [vortex, night, lake, journey] = scenes;
  sky.wrapS = sky.wrapT = dawn.wrapS = THREE.MirroredRepeatWrapping;
  sky.needsUpdate = dawn.needsUpdate = true;
  const clocks = scenes.map(() => ({ value: 0 }));
  const uSky = { value: sky };

  vortex.background = new THREE.Color(0x1d1b1d);
  vortex.fog = new THREE.Fog(0x55525a, 12, 42);
  vortex.add(new THREE.HemisphereLight(0xf4f4f8, 0xc9c8cf, 2.4));
  light(vortex, 0xffffff, 1.4, .3, 1, .2);
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), shader(/* glsl */ `
    uniform sampler2D uSky;
    void main() {
      vec2 c = (vUv - .5) / .13;
      float a = uTime * .01;
      mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
      vec3 col = pow(texture2D(uSky, turn * c * .42 + .5).rgb, vec3(1.3)) * .8;
      gl_FragColor = vec4(mix(col, vec3(.13, .125, .135), smoothstep(.35, 1.25, length(c)) * .85), 1.);
    }
  `, { uSky, uTime: clocks[0] }, { depthWrite: false }));
  disc.rotation.x = Math.PI / 2;
  disc.renderOrder = -100;
  vortex.add(disc);

  night.fog = new THREE.FogExp2(0x1f1d20, .022);
  night.add(new THREE.AmbientLight(0xffffff, .25));
  light(night, 0xffffff, 2.6, -2, 3, -6);
  const nightSky = gradient(night, 0x3a373d, 0x201e22, 0x0f0e10, 0x1c1b1f, 0, .55, 3);
  const shafts = additive(night, 70, 50, /* glsl */ `
    void main() {
      vec2 p = vUv - vec2(.5, 1.05);
      float a = atan(p.x, -p.y);
      float rays = pow(.5 + .5 * sin(a * 23. + uTime * .15) * sin(a * 37. - uTime * .11 + 1.3), 3.);
      float mask = (1. - smoothstep(.1, 1.05, length(p))) * (1. - smoothstep(0., .7, abs(a)));
      gl_FragColor = vec4(vec3(.85, .86, .9) * rays * mask * .06, 1.);
    }
  `, { uTime: clocks[1] });
  shafts.position.set(0, 4, 4);
  const earth = new THREE.Group();
  earth.position.set(0, -4.7923, -17.8219);
  earth.quaternion.set(-.159, 0, 0, .9873).normalize();
  earth.scale.setScalar(2.834);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(.355, 96, 64), new THREE.MeshStandardMaterial({
    map: moon, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: moon, emissiveIntensity: .38,
  }));
  earth.add(globe);
  night.add(earth);
  const halo = additive(night, 2.3 * 2.834, 2.3 * 2.834, /* glsl */ `
    void main() {
      float r = length(vUv * 2. - 1.);
      float g = (1. - smoothstep(.33, 1., r)) * .45 + (1. - smoothstep(.33, .5, r)) * .25;
      gl_FragColor = vec4(vec3(.92, .93, .96) * g * .34, 1.);
    }
  `, {});
  halo.position.copy(earth.position);
  let previousPath = 0, dragVelocity = 0;

  lake.background = new THREE.Color(0x121113);
  lake.add(new THREE.HemisphereLight(0xf2efe9, 0x6a6770, 2.2));
  light(lake, 0xfff5e6, 1.5, 0, .4, 1);
  const uSun = { value: 0 };
  const uSunDir = { value: new THREE.Vector3(0, -.02, 1).normalize() };
  const horizonUniforms = { uDawn: { value: dawn }, uSun, uSunDir };
  const daylight = dome(lake, 1500, shader(dawnShader + /* glsl */ `
    void main() {
      gl_FragColor = vec4(domeCol(normalize(vWorld - cameraPosition), 1.), 1.);
    }
  `, horizonUniforms));
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), shader(dawnShader + /* glsl */ `
    uniform sampler2D uSky;
    void main() {
      vec2 p = vWorld.xz;
      float n1 = texture2D(uSky, p * .004).r;
      float n2 = texture2D(uSky, p * .021 + .3).r;
      float n3 = texture2D(uSky, p * .09).r;
      float cracks = (1. - smoothstep(0., .02, abs(n2 - .52))) * .5
                   + (1. - smoothstep(0., .015, abs(n3 - .5))) * .25;
      vec3 ray = vWorld - cameraPosition;
      float dist = length(ray);
      vec3 V = normalize(ray);
      vec3 col;
      if (cameraPosition.y >= 0.) {
        vec3 base = mix(vec3(.43, .43, .46), vec3(.78, .78, .8), n1 * .6 + n2 * .4);
        base = mix(base, vec3(.93, .94, .96), cracks);
        vec3 noise = vec3(n2 - .5, n3 - .5, n1 - .5) * .035;
        vec3 reflected = normalize(reflect(V, vec3(0., 1., 0.)) + noise);
        float fresnel = .25 + .75 * pow(1. - max(-V.y, 0.), 5.);
        col = mix(base, domeCol(reflected, 0.), fresnel * .8);
        vec3 horizon = normalize(vec3(V.x, -.001, V.z));
        col = mix(col, domeCol(horizon, 0.), smoothstep(250., 1400., dist));
      } else {
        vec3 bright = vec3(.72, .72, .75) * (.7 + .5 * n2);
        col = mix(vec3(.16, .155, .165), bright, pow(max(V.y, 0.), 1.2));
        col += vec3(.93, .94, .96) * cracks * .65;
        col = mix(col, vec3(.12, .115, .125), smoothstep(10., 120., dist));
      }
      gl_FragColor = vec4(col, 1.);
    }
  `, { ...horizonUniforms, uSky }, { side: THREE.DoubleSide }));
  ice.rotation.x = -Math.PI / 2;
  lake.add(ice);
  // Omit the +Y face: it would otherwise hide the luminous underside of the lake.
  const boxGeometry = new THREE.BoxGeometry(600, 300, 600);
  const faces = Array.from(boxGeometry.index!.array);
  faces.splice(12, 6);
  boxGeometry.setIndex(faces);
  boxGeometry.clearGroups();
  const volume = new THREE.Mesh(boxGeometry, new THREE.MeshBasicMaterial({ color: 0x121113, side: THREE.BackSide }));
  volume.position.y = -150.5;
  volume.visible = false;
  lake.add(volume);
  const sun = additive(lake, 430, 430, /* glsl */ `
    uniform float uSun;
    void main() {
      vec2 p = vUv * 2. - 1.;
      float r = length(p);
      float a = atan(p.y, p.x);
      float rays = pow(.5 + .5 * sin(a * 18. + uTime * .05) * sin(a * 29. - uTime * .04 + 2.), 4.);
      float g = ((1. - smoothstep(0., 1., r)) * rays * .35 + (1. - smoothstep(0., .5, r)) * .15) * mix(.4, 1., uSun);
      gl_FragColor = vec4(vec3(1., .97, .92) * g * .8, 1.);
    }
  `, { uTime: clocks[2], uSun });

  journey.fog = new THREE.Fog(0x2b292c, 6, 60);
  journey.add(new THREE.HemisphereLight(0xf1f2f6, 0x9d9ba3, 2.5));
  light(journey, 0xffffff, 1.6, -.4, 1, -.6);
  const winter = gradient(journey, 0x5f5b60, 0x3a373b, 0x1c1a1c, 0x3a383c, .2, .35, 4);
  const clouds = dome(journey, 800, shader(/* glsl */ `
    uniform sampler2D uSky;
    void main() {
      vec3 dir = normalize(vWorld - cameraPosition);
      vec2 coord = dir.xz / (abs(dir.y) + .35) * .35 + .5 + vec2(uTime * .002, 0.);
      float alpha = smoothstep(-.05, .25, dir.y) * .55 + (1. - smoothstep(-.35, .05, dir.y)) * .25;
      gl_FragColor = vec4(texture2D(uSky, coord).rgb * .62, alpha);
    }
  `, { uSky, uTime: clocks[3] }, { transparent: true }));

  return (i: number, time: number, camPath: number, camera: THREE.PerspectiveCamera, dtMs: number, dragDx: number) => {
    clocks[i].value = time;
    if (i === 1) {
      nightSky.position.copy(camera.position);
      halo.quaternion.copy(camera.quaternion);
      const rate = Math.min(1 + Math.abs(camPath - previousPath) * 3000, 13.043);
      previousPath = camPath;
      dragVelocity += dragDx * .0004;
      globe.rotation.y += .0001 * Math.PI * 2 * rate * (dtMs / 16) + dragVelocity;
      dragVelocity *= .92;
    } else if (i === 2) {
      daylight.position.copy(camera.position);
      uSun.value = THREE.MathUtils.smoothstep(camPath, 0, .7);
      uSunDir.value.set(0, -.02 + .08 * uSun.value, 1).normalize();
      sun.position.copy(camera.position).addScaledVector(uSunDir.value, 1400);
      sun.quaternion.copy(camera.quaternion);
      sun.visible = camera.position.y > 0;
      daylight.visible = camera.position.y >= 0;
      volume.visible = camera.position.y < 0;
    } else if (i === 3) {
      winter.position.copy(camera.position);
      clouds.position.copy(camera.position);
    }
  };
}
