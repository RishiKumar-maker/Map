import * as THREE from 'three';
import {M} from './materials.js';
import {enhance,worldUV} from './pbr.js';
import {createRig} from './lighting.js';
import {createTerrain} from './terrain.js';
import {createSakura} from './vegetation.js';
import {createWater} from './water.js';
import {mergeStatic} from './merge.js';
import {createComplex} from './temple-complex.js';
import {createDetails} from './details.js';
import {createModel} from './models.js';
import {createExplorer} from './controls.js';
import {createTour} from './tour.js';
import {optimise,reflection} from './optimize.js';
import {createPerf} from './perf.js';
import {exportGLB} from './export.js';
const L=await (await fetch('./layout.json',{cache:'no-cache'})).json();
const phone=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,1,.3,1500);
const setNight=enhance(renderer,scene,createRig(scene,L.rules));
const terrain=createTerrain(L), ground=mergeStatic(terrain.group);
terrain.tiles.traverse(o=>o.isMesh&&worldUV(o.geometry,5));
const complex=createComplex(L,terrain), court=mergeStatic(complex.group);
const details=createDetails(L,terrain), sakura=createSakura(L,terrain);
const water=createWater(L,phone?512:1024);
const models=[...L.buildings,...L.bridges].map(s=>mergeStatic(createModel(s)));
const still=new THREE.Mesh(new THREE.PlaneGeometry(400,400).rotateX(-Math.PI/2),M.water);still.position.y=-.7;still.visible=false;
// one draw call per material for all static geometry; the separate originals are kept for export
const batch=new THREE.Group();batch.add(...[ground,court,...models].map(o=>o.clone(true)));
scene.add(mergeStatic(batch),details.group,sakura.group,water.group,still,terrain.tiles);
const cull=optimise(scene,batch,details.group,water.group.children[0],sakura,L.canal.path,L.screens);
let range=1;
const explorer=createExplorer(camera,renderer.domElement,L,terrain), tour=createTour(camera,L.tour);
const endTour=()=>{if(tour.on){tour.stop();explorer.takeOver()}};
renderer.domElement.addEventListener('pointerdown',endTour);addEventListener('keydown',endTour);
let high=true,night=false,ratio=Math.min(devicePixelRatio,1.5);
const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,ratio));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.userData.fov=camera.fov=Math.min(60,Math.max(38,2*Math.atan(.84/camera.aspect)*180/Math.PI));camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();
const ui=document.getElementById('ui');
const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();b.blur()};ui.append(b);return b};
button('▶ Tour',()=>tour.start());button('Walk',()=>explorer.setMode('walk'));button('Fly',()=>explorer.setMode('fly'));
L.camera_shots.forEach(s=>button(s.name,()=>explorer.shot(s)));
button('Day / Night',()=>{setNight(night=!night,water);cull.reset();renderer.shadowMap.needsUpdate=true});
const quality=button('Reflections',()=>{high=!high;showWater()});
function showWater(){water.group.children[0].visible=high;still.visible=!high;quality.textContent=`Reflections: ${high?'on':'off'}`}
showWater();
const menu=document.createElement('select');
menu.append(new Option('Export GLB…',''),new Option('Whole map','all'),new Option('Sakura tree + LODs','tree'),new Option('Sun','sun'),new Option('Moon','moon'),...[...L.buildings,...L.bridges].map(b=>new Option(b.name,b.id)));
menu.onchange=async()=>{const id=menu.value;menu.value='';menu.blur();if(!id)return;
  try{if(id==='sun'||id==='moon')await exportGLB([scene.getObjectByName(id)],id);else if(id==='tree')await exportGLB([sakura.lodAsset()],'sakura-tree-lods');else if(id==='all')await exportGLB([terrain.tiles,ground,court,details.group,sakura.group,still,...models],'sakura-temple-valley');
    else await exportGLB([models.find(m=>m.name===id)],id)}catch(e){alert('Export failed: '+e.message)}};
ui.append(menu);
setTimeout(()=>document.getElementById('hint').hidden=true,8000);
// compile day and night shaders up front, to avoid stutters later
const hint=document.getElementById('hint'), help=hint.textContent;hint.textContent='Preparing graphics…';
for(const n of[true,false]){setNight(n,water);await renderer.compileAsync(scene,camera)}
hint.textContent=help;
// steady frame rate: cap plus automatic quality (see perf.js)
const perf=createPerf(q=>{ratio=q.scale;sakura.quality(q.lod,q.petals);range=q.lod;reflection.every=q.reflect;resize()},phone);
const mode=button('',()=>{perf.cycle();label()}), cap=button('',()=>{perf.target=perf.target===30?60:30;label()});
const label=()=>{mode.textContent=`Quality: ${perf.name}`;cap.textContent=`Cap: ${perf.target} fps`};label();
let bench=null;
button('Benchmark',()=>{tour.start();bench={time:0,gaps:[]}});
const hud=document.body.appendChild(document.createElement('div'));
hud.style.cssText='position:fixed;right:8px;bottom:12vh;background:#0008;color:#fff;padding:4px 8px;border-radius:6px;pointer-events:none';
const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info'), gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown GPU';
renderer.info.autoReset=false;
let frames=0,since=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=perf.tick(now);if(!dt)return;
  if(tour.on)tour.update(bench?dt*2.7:dt);else explorer.update(dt);
  water.update(dt);cull(camera,range);sakura.update(dt,camera);complex.update(dt);details.update(dt);
  renderer.info.reset();renderer.render(scene,camera);
  const {calls,triangles}=renderer.info.render, stats=()=>`${calls} draws, ${Math.round(triangles/1000)}k triangles`;
  frames++;
  if(now-since>1000){hud.textContent=`${Math.round(frames*1000/(now-since))} fps · ${stats()}`;frames=0;since=now;label()}
  if(bench){bench.gaps.push(perf.gap);bench.time+=perf.gap/1000;
    if(bench.time>40||!tour.on){
      const g=bench.gaps.sort((a,b)=>a-b), avg=g.reduce((a,b)=>a+b,0)/g.length, worst=g[Math.floor(g.length*.99)];
      bench=null;endTour();
      prompt('Copy this report and send it:',`average ${(1000/avg).toFixed(1)} fps, 1% low ${(1000/worst).toFixed(1)}, cap ${perf.target}, ${perf.name}, ${stats()}, ${innerWidth}x${innerHeight} @${renderer.getPixelRatio().toFixed(2)}, ${gpu}`)}}
});
