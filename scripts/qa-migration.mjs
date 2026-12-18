import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const dir=path.resolve(import.meta.dirname,'..');
const url=pathToFileURL(path.join(dir,'dist','index.html')).href;
const browser=await chromium.launch({channel:'msedge',headless:true});
const issues=[];
try{
for(const [width,height,reducedMotion] of [[1440,900,'no-preference'],[390,844,'reduce']]){
  const context=await browser.newContext({viewport:{width,height},locale:'zh-CN',offline:true,reducedMotion,hasTouch:width<744});
  const page=await context.newPage();
  page.on('console',m=>{if(m.type()==='error'||/unavailable|shader error/i.test(m.text()))issues.push(m.text())});
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())});
  const canvas=page.locator('.northline canvas');
  const scene=async(name)=>{
    await page.waitForFunction(name=>document.querySelector('.northline canvas')?.dataset.scene===name,name,{timeout:12000});
    assert.equal(await canvas.getAttribute('data-status'),'ready');
    console.log(width,name,await page.evaluate(()=>scrollY));
  };
  await page.goto(`${url}#/`);
  await scene('vortex');
  await page.screenshot({path:path.join(dir,'shots',`migration-${width}-vortex.png`)});
  const hero=await page.locator('.hero-primary').boundingBox();
  assert(hero&&hero.y+hero.height<=height&&hero.y>0,'primary action is visible');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const sound=page.locator('.wind-toggle');
  assert.equal(await sound.getAttribute('aria-pressed'),'false');
  await sound.click();await page.waitForFunction(()=>document.querySelector('.wind-toggle')?.getAttribute('aria-pressed')==='true');
  await sound.click();await page.waitForFunction(()=>document.querySelector('.wind-toggle')?.getAttribute('aria-pressed')==='false');
  const transition=async(name)=>page.waitForFunction(name=>document.querySelector('.northline canvas')?.dataset.transition===name,name,{timeout:12000});
  if(reducedMotion==='no-preference'){
    await page.evaluate(()=>window.scrollTo(0,innerHeight*.5));
    await transition('circle');
    await page.mouse.move(75,50);await page.mouse.move(145,155,{steps:5});
  }
  await page.locator('.hero-process-button').click();
  await scene('moon');assert.equal(new URL(page.url()).hash,'#/');
  await page.screenshot({path:path.join(dir,'shots',`migration-${width}-moon.png`)});
  if(reducedMotion==='no-preference'){
    await page.evaluate(()=>{
      const y=document.querySelector('.dd').getBoundingClientRect().top+scrollY;
      window.scrollTo(0,y-innerHeight*.28);
    });
    await transition('wipe');
  }
  await page.evaluate(()=>{const el=document.querySelector('.dd');window.scrollTo(0,el.getBoundingClientRect().top+scrollY+(el.offsetHeight-innerHeight)*.15)});
  await scene('lake');
  await page.screenshot({path:path.join(dir,'shots',`migration-${width}-lake.png`)});
  if(reducedMotion==='no-preference'){
    await page.evaluate(()=>{const el=document.querySelector('.dd');window.scrollTo(0,el.getBoundingClientRect().top+scrollY+(el.offsetHeight-innerHeight)*.48)});
    await transition('lens');
    await page.waitForFunction(()=>Number(document.querySelector('.flight-lens')?.style.opacity)>.5);
    await page.screenshot({path:path.join(dir,'shots','migration-1440-lens.png')});
  }
  await page.evaluate(()=>document.scrollingElement.scrollTop=document.scrollingElement.scrollHeight);
  await scene('flight');
  await page.screenshot({path:path.join(dir,'shots',`migration-${width}-flight.png`)});
  assert.equal(await page.locator('.dd-cta').count(),1);
  await page.goto(`${url}#/configure`);await scene('moon');
  await page.goto(`${url}#/workbench`);await scene('lake');
  await page.goto(`${url}#/guide`);await scene('flight');
  await context.close();
}
assert.deepEqual(issues,[]);
console.log('Offline migration checks passed.');
}finally{await browser.close()}
