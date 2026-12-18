import * as T from 'three';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { Route } from '../lib/useHashRoute';
import { addWorld } from './world';
import { addWildlife } from './birds';
import { createPost } from './post';
import sky from '../assets/northline/sky.webp';
import moon from '../assets/northline/moon.webp';
import dawn from '../assets/northline/dawn.webp';
import crystals from '../assets/northline/crystals.webp';

gsap.registerPlugin(ScrollTrigger, CustomEase);
const ease = CustomEase.create('camInOut', 'M0,0 C0.1,0 0.1,0.1 0.5,0.5 0.9,0.9 0.9,1 1,1');
const reveal = CustomEase.create('customInOut', 'M0,0 C0.32,0.02 0,1 1,1');
const clamp = (v:number) => Math.max(0, Math.min(1, v));
const segment = (v:number, a:number, b:number) => clamp((v-a)/(b-a));
const path = (points:number[][]) => new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
const cameras = [
  path([[0,-16.1408,0],[0,-7.9607,0]]),
  path([[0,-4.7923,-23.277],[.285,-3.8584,-22.0058],[.8017,-3.729,-20.9838],[.9678,-4.6098,-20.7366],[.9688,-7.3717,-20.7359]]),
  path([[0,41.3504,-25],[0,-12.7566,-25]]),
  path([[0,-6,55.1432],[0,-6,-.0855],[0,-6,-1.8722],[-1.2914,-5.9606,-2.3088],[-1.7217,-5.921,-1.4372],[-1.5363,-5.8354,-.1971],[-.7147,-5.675,.7562],[.1514,-5.5373,1.1893],[2.1304,-5.4238,1.3347],[2.9056,-7.2787,1.0157],[2.9056,-10.0813,1.0157]])
];
const targets = [
  path([[0,-9.3537,0],[0,-.5669,0]]),
  path([[0,-4.7923,-17.8219],[.5203,-4.4738,-17.8219],[1.2697,-4.4301,-17.8219],[1.6758,-4.8978,-17.8219],[1.7095,-5.8607,-17.8219],[1.7095,-8.4414,-17.8219]]),
  path([[0,50.0032,0],[0,-20.2228,0]]),
  path([[0,-6,61.9111],[0,-6,56.8927],[0,-6,16.9843],[0,-6,5.7415],[0,-6,.0024]])
];
const pivot = [16,9.5,50,5], vignette = [.48,.2,.45,.55];
const still: Record<Exclude<Route,'home'>,number[]> = {
  configure:[1,.31],workbench:[2,.59],report:[2,.42],guide:[3,.68],'case-study':[3,.83]
};
const texture = async (url:string) => {
  const tex = await new T.TextureLoader().loadAsync(url);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
};

// A single scrubbed distance keeps both sides of a transition in sync, even on large jumps.
export function trackPage(route:Route, reduced:boolean, state:{y:number; example:number; tour:number; range:number}) {
  if(route!=='home') return;
  const home=document.querySelector<HTMLElement>('.home-main')!;
  const example=home.querySelector<HTMLElement>('.finding-preview')!;
  const tour=home.querySelector<HTMLElement>('.dd')!;
  const measure=()=>{
    state.example=example.getBoundingClientRect().top+scrollY;
    state.tour=tour.getBoundingClientRect().top+scrollY;
    state.range=Math.max(1,tour.offsetHeight-innerHeight);
  };
  measure();
  const lenis = reduced ? null : new Lenis({duration:2,easing:t=>1-(1-t)**3,smoothWheel:true});
  const tick=(seconds:number)=>lenis?.raf(seconds*1000);
  if(lenis){
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(tick);
    lenis.on('scroll',ScrollTrigger.update);
  }
  state.y=0;
  const ctx=gsap.context(()=>{
    gsap.fromTo(state,{y:0},{y:()=>state.tour+state.range,ease:'none',scrollTrigger:{
      trigger:home,start:'top top',end:'bottom bottom',invalidateOnRefresh:true,
      scrub:reduced?true:1.5,onRefreshInit:measure,
    }});
  },home);
  const observer=new ResizeObserver(()=>{measure();ScrollTrigger.refresh()});
  observer.observe(home);
  return ()=>{observer.disconnect();ctx.revert();gsap.ticker.remove(tick);lenis?.destroy()};
}

export async function mountFlight(canvas:HTMLCanvasElement, lens:HTMLElement, state:{route:Route; reduced:boolean; y:number;example:number;tour:number;range:number},signal:AbortSignal){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
  if(!gl||!gl.getExtension('EXT_color_buffer_float')) {canvas.dataset.status='fallback';return}
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.NoToneMapping;
  const scenes=Array.from({length:4},()=>new T.Scene());
  const views=scenes.map(()=>new T.PerspectiveCamera(55,1,.015,4000));
  const buffers=scenes.map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}));
  const post=createPost(renderer);
  const loaded:T.Texture[]=[];
  const origin=new T.Vector2(), cursor=new T.Vector2(), smooth=new T.Vector2(), trail=new T.Vector2();
  const touch=matchMedia('(pointer:coarse)');
  const rings=lens.querySelectorAll('circle'), cross=lens.querySelector('path')!, label=lens.querySelector('span')!;
  const rot=new T.Quaternion(), euler=new T.Euler();
  let drag=0, lastX=0,lastY=0, dragging=false, inside=false, dirty=true, elapsed=0,last=0, frame=0;
  function dispose(){
    cancelAnimationFrame(frame);
    for(const scene of scenes) scene.traverse(obj=>{
      if(obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line || obj instanceof T.Sprite){
        obj.geometry.dispose();
        for(const mat of [obj.material].flat()){mat.map?.dispose();mat.dispose()}
        if(obj instanceof T.InstancedMesh)obj.dispose();
      }
    });
    for(const tex of loaded)tex.dispose();
    buffers.forEach(b=>b.dispose());post.dispose();renderer.dispose();
  }
  const results=await Promise.allSettled([sky,moon,dawn,crystals].map(async url=>{
    const tex=await texture(url);loaded.push(tex);return tex;
  }));
  if(signal.aborted){dispose();return}
  const maps=results.flatMap(result=>result.status==='fulfilled'?[result.value]:[]);
  if(maps.length!==4){dispose();throw new Error('A migration texture could not be decoded')}
  const [cloud,globe,ice,sheet]=maps;
  const world=addWorld(scenes,cloud,globe,ice);
  let wildlife:Awaited<ReturnType<typeof addWildlife>>;
  try { wildlife=await addWildlife(scenes,sheet,innerWidth<744); }
  catch(error){dispose();throw error}
  if(signal.aborted){dispose();return}
  signal.addEventListener('abort',dispose,{once:true});
  function resize(){
    const w=innerWidth,h=innerHeight;
    const ratio=Math.min(devicePixelRatio,w<744?1.75:1.5,Math.sqrt(3600000/(w*h)));
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
    for(const buf of buffers)buf.setSize(canvas.width,canvas.height);
    post.resize(canvas.width,canvas.height);
    const box=lens.getBoundingClientRect();origin.set(box.left/w,1-box.top/h);
    dirty=true;
  }
  resize();window.addEventListener('resize',resize,{signal});
  window.addEventListener('pointerdown',e=>{
    dragging=state.route==='home' && canvas.dataset.scene==='moon' && !(e.target as Element).closest('a,button,input,.finding-card');
    lastX=e.clientX; lastY=e.clientY;
  },{signal});
  window.addEventListener('pointermove',e=>{
    if(state.route!=='home'||state.reduced)return;
    const x=e.clientX/innerWidth, y=1-e.clientY/innerHeight;
    const dx=e.clientX-lastX,dy=lastY-e.clientY;
    if(dragging) drag+=dx;
    if(!touch.matches){
      cursor.set(2*x-1,2*y-1);
      if(inside)post.splat(x,y,dx/innerWidth,dy/innerHeight);
    }
    inside=true;lastX=e.clientX;lastY=e.clientY;
  },{signal,passive:true});
  const release=()=>{dragging=false};
  window.addEventListener('pointerup',release,{signal});window.addEventListener('pointercancel',release,{signal});
  document.documentElement.addEventListener('pointerleave',()=>{cursor.set(0,0);inside=false;release()},{signal});
  canvas.addEventListener('webglcontextrestored',()=>{dirty=true},{signal});
  const place=(i:number,p:number,dt:number)=>{
    const cam=views[i],w=innerWidth,h=innerHeight;
    const progress=i===1?ease(segment(p,.596,1)):p;
    const target=i===3?ease(segment(p,-.0013,.8048)):progress;
    const f=i===1?65+15*(ease(clamp(p/.596))-progress):80;
    cam.filmGauge=100;
    // Leave the face of the moon alongside the sample instead of underneath the chart.
    cam.setViewOffset(w,h,i===1&&w>=900?.28*w:0,i===0?h*.12:0,w,h);
    cam.setFocalLength(f);
    cam.up.set(0,i===0?0:1,i===0?-1:0);
    cameras[i].getPointAt(progress,cam.position);
    cam.lookAt(targets[i].getPointAt(target));
    if(i===0&&!state.reduced)cam.translateZ(3*Math.pow(2,-10*clamp(elapsed/3)));
    if(i===1)cam.translateZ(2.5*(1-clamp(p/.246)));
    if(state.route==='home'&&!touch.matches&&!state.reduced){
      if(i>=2){
        const wave=(a:number,b:number)=>(Math.sin(elapsed*.8*a+b)+.4*Math.sin(elapsed*1.37*a+2*b))*.7;
        cam.translateX(.082*wave(.29,1));cam.translateY(.082*wave(.29,3));cam.translateZ(.082*wave(.29,5));
        cam.rotateX(.046*wave(.1,0));cam.rotateY(.046*wave(.1,2));cam.rotateZ(.046*wave(.1,4));
      }
      cam.translateZ(-pivot[i]);cam.quaternion.multiply(rot.setFromEuler(euler.set(smooth.y*.024,-smooth.x*.024,0)));
      cam.rotateZ((smooth.x-trail.x)*-.05);cam.translateZ(pivot[i]);
    }
    world(i,elapsed,p,cam,dt,drag);wildlife(i,elapsed,p,w/h,origin);
    renderer.setRenderTarget(buffers[i]);renderer.render(scenes[i],cam);
  };
  let previous='';
  function draw(now:number){
    frame=requestAnimationFrame(draw);
    const {route,reduced,y,example,tour,range}=state;
    const home=route==='home';
    const key=`${route}/${reduced}/${Math.round(y)}`;
    if(document.hidden||gl!.isContextLost()||(!dirty&&key===previous&&(reduced||now-last<(home?15:48))))return;
    previous=key;dirty=false;
    const dt=reduced?0:Math.min(80,now-last)*(home?1:.36);last=now;elapsed+=dt/1000;
    smooth.lerp(cursor,clamp(.032*dt/16));trail.lerp(cursor,clamp(.025*dt/16));
    const chapter=(y-tour)/range;
    const transitions=[segment(y,example*.16,example*.9),segment(y,example+(tour-example)*.24,tour+range*.035),segment(chapter,.405,.575)];
    const paths=[.6*clamp(y/example),.82*segment(y,example*.5,tour),segment(chapter,-.02,.46),.99*segment(chapter,.5,1)];
    let i=0;
    if(home){while(i<3&&transitions[i]>=1)i++}
    else {const [idx,value]=still[route];i=idx;paths[i]=value}
    const stage=home?(transitions[i]||0):0;
    let p=stage;
    const magnifying=i===2&&stage>0&&!reduced;
    if(magnifying){
      const stop=innerWidth>=innerHeight?.39:.435*innerWidth/innerHeight;
      p=stop*Math.sin(clamp(stage/.33)*Math.PI/2)+(1-stop)*(1-Math.cos(segment(stage,.5,1)*Math.PI/2));
      lens.style.opacity=String(clamp(stage/.1)*(1-segment(stage,.5,.6)));
      lens.style.transform=`scale(${2-Math.cos(segment(stage,.5,.65)*Math.PI/2)})`;
      rings.forEach((r,j)=>{const t=reveal(clamp((stage-j*.05)/.35));r.style.transform=`rotate(${(1-t)*(j?-33:33)}deg) scale(${t})`});
      cross.style.transform=`scale(${reveal(clamp(stage/.3))})`;
      label.style.opacity=String(segment(stage,.2,.3)*(1-segment(stage,.5,.55)));
    }else lens.style.opacity='0';
    if(reduced){if(p>=.5)i++;p=0;paths.splice(0,4,0,.28,.48,.81)}
    place(i,paths[i],dt);
    if(p>0)place(i+1,paths[i+1],dt);
    drag=0;
    post.render(buffers[i].texture,p>0?buffers[i+1].texture:null,i,p,elapsed,origin,T.MathUtils.lerp(vignette[i],vignette[i+1]??vignette[i],p));
    const scene=['vortex','moon','lake','flight'][i];
    if(canvas.dataset.scene!==scene)canvas.dataset.scene=scene;
    const transition=p>0?['circle','wipe','lens'][i]:'';
    if(canvas.dataset.transition!==transition)canvas.dataset.transition=transition;
    if(canvas.dataset.status!=='ready')canvas.dataset.status='ready';
  }
  frame=requestAnimationFrame(draw);
}
