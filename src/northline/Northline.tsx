import { useEffect, useRef, useState } from 'react';
import type { Route } from '../lib/useHashRoute';
import { t, useLanguage } from '../lib/i18n';
import { usePrefersReducedMotion } from '../lib/useReducedMotion';
import { mountFlight, trackPage } from './flight';

function wind(){
  const context=new AudioContext();
  const buffer=context.createBuffer(1,context.sampleRate*8,context.sampleRate);
  const channel=buffer.getChannelData(0);
  let acc=0;
  for(let i=0;i<channel.length;i++){
    acc=(acc+.02*(Math.random()*2-1))/1.02;
    channel[i]=acc*3.5;
  }
  const noise=context.createBufferSource(), filter=context.createBiquadFilter(), lfo=context.createOscillator();
  const depth=context.createGain(), volume=context.createGain();
  noise.buffer=buffer;noise.loop=true;
  filter.type='lowpass';filter.frequency.value=600;lfo.frequency.value=.07;depth.gain.value=260;
  lfo.connect(depth).connect(filter.frequency);noise.connect(filter).connect(volume).connect(context.destination);
  volume.gain.value=0;noise.start();lfo.start();
  return {context,volume};
}

export default function Northline({route}:{route:Route}){
  const {lang}=useLanguage();
  const reduced=usePrefersReducedMotion();
  const state=useRef({route,reduced,y:0,example:1,tour:2,range:1});
  const canvas=useRef<HTMLCanvasElement>(null),lens=useRef<HTMLDivElement>(null);
  const audio=useRef<ReturnType<typeof wind>|null>(null);
  const [sound,setSound]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    Object.assign(state.current,{route,reduced});
    return trackPage(route,reduced,state.current);
  },[route,reduced]);
  useEffect(()=>{
    const controller=new AbortController();
    const start=requestAnimationFrame(()=>{
      mountFlight(canvas.current!,lens.current!,state.current,controller.signal).catch(err=>{
        if(canvas.current)canvas.current.dataset.status='fallback';
        console.warn('Northline background unavailable',err);
      });
    });
    return ()=>{cancelAnimationFrame(start);controller.abort();void audio.current?.context.close()};
  },[]);
  async function toggle(){
    try{
      const {context,volume}=audio.current??=wind();
      await context.resume();
      const now=context.currentTime;
      volume.gain.cancelScheduledValues(now);
      volume.gain.setValueAtTime(volume.gain.value,now);
      volume.gain.linearRampToValueAtTime(sound?0:.5,now+(sound?.2:.8));
      setSound(!sound);setError(false);
    }catch{setError(true)}
  }
  const name=error?t(lang,'Audio unavailable, retry','声音不可用，点击重试'):sound?t(lang,'Mute wind','关闭风声'):t(lang,'Enable wind','开启风声');
  return <>
    <div className="northline" aria-hidden="true">
      <canvas ref={canvas} />
      <div className="flight-lens" ref={lens}>
        <svg viewBox="0 0 300 300" fill="none" stroke="currentColor">
          <path d="M118 150h14m36 0h14M150 118v14m0 36v14" />
          <circle cx="150" cy="150" r="149" strokeDasharray="460 20 2 20"/>
          <circle cx="150" cy="150" r="138" strokeDasharray="2 6" opacity=".6" strokeWidth=".7"/>
        </svg>
        <span>{t(lang,'Ice crystals','冰晶')}<br/>200×</span>
      </div>
    </div>
    <button type="button" className="wind-toggle" aria-label={name} title={name} aria-pressed={sound} onClick={toggle}>
      <i/><i/><i/><i/><span>{name}</span>
    </button>
  </>;
}
