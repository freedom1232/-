import * as THREE from 'three';

const vertexShader = `varying vec2 uv0; void main(){uv0=.5+.5*position.xy;gl_Position=vec4(position.xy,0.,1.);}`;
const blendShader = /* glsl */ `
varying vec2 uv0;
uniform sampler2D src,dst;
uniform float p,aspect,time;
uniform vec2 origin;
uniform int kind;
void main(){
  vec2 a=uv0,b=uv0,metric=vec2(aspect,1.);
  float f;
  if(kind==0){
    vec3 col=texture2D(src,a).rgb;
    float r=mix(-.4,length(vec2(.5))*max(1.,aspect)+.4,p);
    float edge=.4-(1.-clamp(dot(col,vec3(.2126,.7152,.0722)),0.,1.))*.3;
    f=1.-smoothstep(r-edge,r+edge,length((a-.5)*metric));
    gl_FragColor=vec4(mix(col,texture2D(dst,b).rgb,f),1.);return;
  } else if(kind==1){
    float angle=.23*(1.-min(p/.98,1.)),c=cos(angle),s=sin(angle);
    vec2 line=mat2(c,-s,s,c)*vec2(a.x-1.,a.y);
    f=1.-smoothstep(-.001,.001,line.y-p);
  } else {
    vec2 d=a-origin;
    float len=length(d*metric);
    float r=p*length(max(origin,1.-origin))*max(1.,aspect);
    float rel=len/max(.00001,r);
    f=1.-smoothstep(r-.06,r-.03,len);
    a=origin+d*mix(1.,.5,p);
    float noise=.217*sin(10.*len-time*1.793);
    float pinch=(.6+noise)*(1.-clamp((p-.35)/.65,0.,1.))*pow(min(1.,rel),2.);
    float zoom=mix(mix(.62,1.,p),1.,min(1.,rel/.457));
    float shake=10.*(1.-smoothstep(0.,.5,p))*sin(time*1.793+len*10.);
    float amp=.01*smoothstep(0.,.2,p)*(1.-smoothstep(.7,1.,p));
    float ripple=cos(len*20.-time*6.+shake)*amp*(1.-smoothstep(.02,.12,abs(r-len)));
    b=origin+d*((1.-pinch)*zoom+ripple/max(.00001,len));
  }
  gl_FragColor=vec4(mix(texture2D(src,a).rgb,texture2D(dst,b).rgb,f),1.);
}`;

const finishShader = /* glsl */ `
varying vec2 uv0;
uniform sampler2D imageTex,velocity;
uniform bool flow;
uniform float time,vignette;
float hashNoise(vec2 pixel){
  vec3 n=fract(pixel.xyx*.1031+fract(time*7.17));
  n+=dot(n,n.yzx+33.33);
  return fract((n.x+n.y)*n.z);
}
void main(){
  vec2 v=flow?texture2D(velocity,uv0).xy:vec2(0.);
  float speed=length(v);
  vec2 d=uv0-.5-v*(.02/max(1.,speed));
  vec3 col=vec3(0.),weights=vec3(0.);
  for(int k=0;k<5;k++){
    float t=float(k)*.25;
    vec3 w=vec3(1.-t,1.-abs(t-.5)*2.,t);
    col+=w*texture2D(imageTex,.5+d*(1.-.032*1.46*dot(d,d)*t)).rgb;
    weights+=w;
  }
  col=pow(max(col/weights+min(speed,1.)*.035,vec3(0.)),vec3(1./2.2));
  float fade=1.-smoothstep(.2,.85,length(uv0-.5)*1.15);
  col=mix(vec3(14.,13.,15.)/255.,col,mix(1.,fade,vignette));
  float y=clamp(dot(col,vec3(.2126,.7152,.0722)),0.,1.);
  float g=2.*hashNoise(gl_FragCoord.xy)-1.;
  float softLight=y+g*(g<0. ? y*(1.-y) : sqrt(y)-y);
  gl_FragColor=vec4(vec3(mix(y,softLight,.152)),1.);
}`;

const fieldHeader = `varying vec2 uv0; uniform sampler2D field; uniform vec2 stepUV;`;
const maxSplats = 16;
const advect = fieldHeader + /* glsl */ `
uniform vec4 impulse[${maxSplats}];
uniform int count;
uniform float aspect,dt;
void main(){
  vec2 v=texture2D(field,uv0).xy;
  v=texture2D(field,uv0-v*stepUV*dt).xy*pow(.969,dt*60.);
  for(int i=0;i<${maxSplats};i++){
    if(i>=count) break;
    vec4 s=impulse[i];
    vec2 d=(uv0-s.xy)*vec2(aspect,1.)/.049;
    v+=s.zw*exp(-dot(d,d));
  }
  gl_FragColor=vec4(v,0.,1.);
}`;
const divergence = fieldHeader + /* glsl */ `
void main(){
  vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
  float l=texture2D(field,uv0-x).x,r=texture2D(field,uv0+x).x;
  float b=texture2D(field,uv0-y).y,t=texture2D(field,uv0+y).y;
  if(uv0.x<x.x) l=-r;
  if(uv0.x>1.-x.x) r=-l;
  if(uv0.y<y.y) b=-t;
  if(uv0.y>1.-y.y) t=-b;
  gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.);
}`;
const jacobi = fieldHeader + /* glsl */ `
uniform sampler2D divergenceTex;
uniform float decay;
void main(){
  vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
  float s=texture2D(field,uv0-x).r+texture2D(field,uv0+x).r
         +texture2D(field,uv0-y).r+texture2D(field,uv0+y).r;
  gl_FragColor=vec4(.25*(s*decay-texture2D(divergenceTex,uv0).r),0.,0.,1.);
}`;
const project = fieldHeader + /* glsl */ `
uniform sampler2D pressureTex;
void main(){
  vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
  vec2 grad=vec2(texture2D(pressureTex,uv0+x).r-texture2D(pressureTex,uv0-x).r,
                 texture2D(pressureTex,uv0+y).r-texture2D(pressureTex,uv0-y).r);
  gl_FragColor=vec4(texture2D(field,uv0).xy-.5*grad,0.,1.);
}`;

export function createPost(renderer: THREE.WebGLRenderer) {
  const camera = new THREE.Camera();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
  const materials: THREE.ShaderMaterial[] = [];
  const targets: THREE.WebGLRenderTarget[] = [];
  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  const compact = half && renderer.capabilities.isWebGL2;
  function target(format: THREE.PixelFormat, filter: typeof THREE.LinearFilter | typeof THREE.NearestFilter) {
    const rt = new THREE.WebGLRenderTarget(1, 1, {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
      format, minFilter: filter, magFilter: filter, generateMipmaps: false, depthBuffer: false,
    });
    targets.push(rt);
    return rt;
  }
  const composite = target(THREE.RGBAFormat, THREE.LinearFilter);
  const velocity = () => target(compact ? THREE.RGFormat : THREE.RGBAFormat, THREE.LinearFilter);
  const scalar = () => target(compact ? THREE.RedFormat : THREE.RGBAFormat, THREE.NearestFilter);
  const flow = velocity(), transported = velocity(), div = scalar();
  let pressure = scalar(), scratch = scalar();
  const aspect = { value: 1 }, time = { value: 0 }, stepUV = { value: new THREE.Vector2() };
  const impulses = Array.from({ length: maxSplats }, () => new THREE.Vector4());
  const texture = () => ({ value: null as THREE.Texture | null });
  function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
    const material = new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, depthWrite: false, depthTest: false,
      blending: THREE.NoBlending, toneMapped: false,
    });
    materials.push(material);
    return material;
  }
  const blend = pass(blendShader, {
    src: texture(), dst: texture(), kind: { value: 0 }, p: { value: 0 },
    origin: { value: new THREE.Vector2() }, aspect, time,
  });
  const output = pass(finishShader, {
    imageTex: texture(), velocity: texture(), flow: { value: false }, time, vignette: { value: 0 },
  });
  const transport = pass(advect, {
    field: { value: flow.texture }, stepUV, aspect,
    dt: { value: 0 }, count: { value: 0 }, impulse: { value: impulses },
  });
  const divergencePass = pass(divergence, { field: { value: transported.texture }, stepUV });
  const solve = pass(jacobi, {
    field: texture(), stepUV, divergenceTex: { value: div.texture }, decay: { value: 1 },
  });
  const subtract = pass(project, {
    field: { value: transported.texture }, stepUV, pressureTex: texture(),
  });
  const triangle = new THREE.Mesh(geometry, output);
  triangle.frustumCulled = false;
  function draw(material: THREE.ShaderMaterial, destination: THREE.WebGLRenderTarget | null) {
    triangle.material = material;
    renderer.setRenderTarget(destination);
    renderer.render(triangle, camera);
  }

  let count = 0, energy = 0, previousTime = -1;
  function resize(w: number, h: number) {
    if (w < 1 || h < 1) return;
    aspect.value = w / h;
    composite.setSize(w, h);
    const scale = 256 / Math.min(w, h);
    const nx = Math.round(w * scale), ny = Math.round(h * scale);
    stepUV.value.set(1 / nx, 1 / ny);
    for (const rt of [flow, transported, div, pressure, scratch]) rt.setSize(nx, ny);
    count = energy = 0;
    previousTime = -1;
  }
  function splat(x: number, y: number, dx: number, dy: number) {
    if (!half || (!dx && !dy)) return;
    if (count < maxSplats) impulses[count++].set(x, y, dx * 500, dy * 500);
    else {
      const tail = impulses[maxSplats - 1];
      tail.set(x, y, tail.z + dx * 500, tail.w + dy * 500);
    }
  }
  function simulate(dt: number) {
    if (!count && !energy) return false;
    if (!energy) {
      // Only allocate and clear the simulation buffers on interaction.
      const clearColor = renderer.getClearColor(new THREE.Color());
      const clearAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0, 0);
      for (const rt of [flow, pressure]) {
        renderer.setRenderTarget(rt);
        renderer.clear(true, false, false);
      }
      renderer.setClearColor(clearColor, clearAlpha);
    }
    for (let i = 0; i < count; i++) energy += Math.hypot(impulses[i].z, impulses[i].w);
    energy = Math.min(energy, 500) * Math.pow(.969, 60 * dt);
    if (energy < .001) {
      count = energy = 0;
      return false;
    }
    transport.uniforms.dt.value = dt;
    transport.uniforms.count.value = count;
    draw(transport, transported);
    count = 0;
    draw(divergencePass, div);
    for (let k = 0; k < 12; k++) {
      solve.uniforms.field.value = pressure.texture;
      solve.uniforms.decay.value = k === 0 ? .991 : 1;
      draw(solve, scratch);
      const swap = pressure;
      pressure = scratch;
      scratch = swap;
    }
    subtract.uniforms.pressureTex.value = pressure.texture;
    draw(subtract, flow);
    return true;
  }
  function render(from: THREE.Texture, to: THREE.Texture | null, index: number, p: number,
                  seconds: number, origin: THREE.Vector2, vignette: number) {
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    time.value = seconds;
    const dt = previousTime < 0 ? 1 / 60 : Math.min(.05, Math.max(.001, seconds - previousTime));
    previousTime = seconds;
    const active = simulate(dt);
    let image = from;
    if (to && p >= 1) image = to;
    else if (to && p > 0) {
      blend.uniforms.src.value = from;
      blend.uniforms.dst.value = to;
      blend.uniforms.kind.value = index;
      blend.uniforms.p.value = p;
      blend.uniforms.origin.value.copy(origin);
      draw(blend, composite);
      image = composite.texture;
    }
    output.uniforms.imageTex.value = image;
    output.uniforms.flow.value = active;
    output.uniforms.velocity.value = active ? flow.texture : null;
    output.uniforms.vignette.value = vignette;
    draw(output, null);
    renderer.autoClear = autoClear;
  }
  function dispose() {
    for (const rt of targets) rt.dispose();
    for (const material of materials) material.dispose();
    geometry.dispose();
  }
  return { resize, splat, render, dispose };
}
