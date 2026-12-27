// Map 2 blockout: organic areas, curved walls, only the current area and its neighbours drawn.
import * as THREE from 'three';
import {M} from './materials.js';
import {createRig} from './lighting.js';
import {temple} from './kit.js';
import {greatBridge} from './great-bridge.js';
import {smallBridge} from './village.js';
import {mergeStatic} from './merge.js';
import {createExplorer} from './controls.js';
const L=await (await fetch('./layout2.json',{cache:'no-cache'})).json(), PI=Math.PI, {clamp}=THREE.MathUtils;
function dist(x,z,line){let best=1e9;for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],dx=line[i][0]-ax,dz=line[i][1]-az,
  t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz))}return best}
// same warped formula the plan was drawn with
function regionAt(x,z){const wx=x+17*Math.sin(z/29)+8*Math.sin(x/16+z/21), wz=z+15*Math.sin(x/33+1)+7*Math.sin(z/18-x/27);
  let best=1,low=1e9;for(const r of L.regions){const s=Math.hypot(wx-r.seed[0],wz-r.seed[1])/r.weight;if(s<low){low=s;best=r.id}}return best}
function ground(x,z){
  if(dist(x,z,L.canal.path)<L.canal.width/2||L.ponds_xzr.some(([a,b,r])=>Math.hypot(x-a,z-b)<r))return -L.canal.depth;
  let h=0;for(const [cx,cz,rx,rz,y] of L.terraces_cx_cz_rx_rz_y)h=Math.max(h,y*clamp((1.5-Math.hypot((x-cx)/rx,(z-cz)/rz))/.5,0,1));
  return h;
}
const local=(x,z,o,a)=>[(x-o.x)*Math.cos(a)-(z-o.z)*Math.sin(a),(x-o.x)*Math.sin(a)+(z-o.z)*Math.cos(a)];
function height(x,z){
  for(const b of L.bridges){const [lx,lz]=local(x,z,b,b.rot*PI/180);if(Math.abs(lx)<b.width/2&&Math.abs(lz)<b.span/2)return b.rise*Math.cos(PI*lz/b.span)}
  return ground(x,z);
}
const yaw=b=>['gate','sanmon','great_hall','pavilion'].includes(b.type)?0:b.rot*PI/180;
const trees=[...L.giant_sakura,L.weeping_sakura];
const cells=new Map(), key=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10);
for(const s of L.walls){const k=key((s[0][0]+s[1][0])/2,(s[0][1]+s[1][1])/2);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)}
function solid(x,z){
  for(let i=-10;i<=10;i+=10)for(let j=-10;j<=10;j+=10)for(const s of cells.get(key(x+i,z+j))||[])if(dist(x,z,s)<.9)return true;
  if(trees.some(([a,c])=>Math.hypot(x-a,z-c)<2.2))return true;
  return L.buildings.some(b=>{const [lx,lz]=local(x,z,b,yaw(b));return Math.abs(lx)<b.w/2&&Math.abs(lz)<b.d/2&&!((b.type==='gate'||b.type==='sanmon')&&Math.abs(lx)<3)});
}
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,1,.3,1500);
const setNight=createRig(scene,{sun:{compass_deg:255,elevation_deg:20},moon:{compass_deg:14,elevation_deg:17}});
const add=o=>{scene.add(o);return o};
// ground with painted paths, water and distant mountains
const geo=new THREE.PlaneGeometry(400,400,220,220).rotateX(-PI/2), p=geo.attributes.position, col=[], c=new THREE.Color();
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=ground(x,z);p.setY(i,h);
  c.set(h<-1?'#5d5344':L.paths.some(l=>dist(x,z,l)<2.6)?'#c4a878':h>1?'#6f8c4c':'#83a05c');col.push(c.r,c.g,c.b)}
geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
add(new THREE.Mesh(geo,M.ground)).receiveShadow=true;
add(new THREE.Mesh(new THREE.PlaneGeometry(400,400).rotateX(-PI/2),M.water)).position.y=-.7;
add(new THREE.Mesh(new THREE.CircleGeometry(900,48).rotateX(-PI/2),M.outer)).position.y=-3;
for(const [r,h,mat] of[[330,70,M.far1],[470,140,M.far2]]){const g=new THREE.CylinderGeometry(r,r,1,120,1,true),q=g.attributes.position;
  for(let i=0;i<q.count;i++){const a=Math.atan2(q.getX(i),q.getZ(i));q.setY(i,q.getY(i)>0?h*(.55+.25*Math.sin(a*7)+.2*Math.sin(a*17+2)):-5)}
  add(new THREE.Mesh(g,mat))}
// walls: two instanced meshes for every segment
const o=new THREE.Object3D(), H=L.wall_height;
const instanced=(g,mat,n)=>{const m=add(new THREE.InstancedMesh(g,mat,n));m.castShadow=m.receiveShadow=true;return m};
const unit=new THREE.BoxGeometry(1,1,1), body=instanced(unit,M.plaster,L.walls.length), cap=instanced(unit,M.ridge,L.walls.length);
L.walls.forEach(([[ax,az],[bx,bz]],i)=>{const x=(ax+bx)/2,z=(az+bz)/2,y=ground(x,z),len=Math.hypot(bx-ax,bz-az);
  o.rotation.set(0,Math.atan2(bx-ax,bz-az),0);
  o.position.set(x,y+H/2,z);o.scale.set(1.1,H,len+.4);o.updateMatrix();body.setMatrixAt(i,o.matrix);
  o.position.y=y+H+.2;o.scale.set(2.1,.45,len+.6);o.updateMatrix();cap.setMatrixAt(i,o.matrix)});
// buildings, merged per area so a whole area can be switched off
const ID={gate:'GATE',sanmon:'SANMON',great_hall:'HALL',pagoda:'PAGODA',residence:'R1',pavilion:'PAV'};
const areas=Object.fromEntries(L.regions.map(r=>[r.id,new THREE.Group()])), landmarks=new THREE.Group();
for(const b of L.buildings){const g=temple({...b,id:ID[b.type]||'H',y:ground(b.x,b.z)});g.rotation.y=yaw(b);
  (['sanmon','great_hall','pagoda','stilt_hall'].includes(b.type)?landmarks:areas[b.region]).add(g)}
for(const g of[landmarks,...Object.values(areas)])add(mergeStatic(g));
for(const b of L.bridges){const g=(b.id==='GREAT'?greatBridge:smallBridge)(b);g.rotation.y=b.rot*PI/180;add(mergeStatic(g))}
// giant cherry stand-ins
const trunks=instanced(new THREE.CylinderGeometry(1.1,2,12,10).translate(0,6,0),M.bark,trees.length);
const clumps=[[0,16,0,1.2],[7,13,2,1],[-7,13,-1,1],[2,13,-8,.9],[-2,14,7,.9],[4,19,3,.8],[-4,19,-3,.8]];
const crowns=instanced(new THREE.IcosahedronGeometry(6,1),M.sakura,trees.length*clumps.length);
trees.forEach(([x,z],i)=>{const y=ground(x,z);o.rotation.set(0,i,0);o.position.set(x,y,z);o.scale.setScalar(1);o.updateMatrix();trunks.setMatrixAt(i,o.matrix);
  clumps.forEach(([dx,dy,dz,k],j)=>{o.position.set(x+dx,y+dy,z+dz);o.scale.setScalar(k);o.updateMatrix();crowns.setMatrixAt(i*clumps.length+j,o.matrix)})});
// which areas touch which
const near=Object.fromEntries(L.regions.map(r=>[r.id,new Set([r.id])]));
for(let x=-198;x<196;x+=4)for(let z=-198;z<196;z+=4){const a=regionAt(x,z),b=regionAt(x+4,z),d=regionAt(x,z+4);near[a].add(b).add(d);near[b].add(a);near[d].add(a)}
const great=L.bridges.find(b=>b.id==='GREAT')||{x:0,z:12};
const shots=[{name:'Gate',pos:[0,4,197],look:[0,8,0]},{name:'Great bridge',pos:[great.x+22,8,great.z+28],look:[great.x,4,great.z]},
  {name:'Temple',pos:[-2,12,-30],look:[-6,30,-156]},{name:'Overview',pos:[0,250,260],look:[0,0,-10]}];
const explorer=createExplorer(camera,renderer.domElement,{rules:{spawn:[0,197]},buildings:[],sakura:[],hero_weeping_sakura:[999,999]},{height,solid});
const ui=document.getElementById('ui'), button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();b.blur()};ui.append(b)};
let night=false,frame=0,frames=0,since=performance.now();
button('Walk',()=>explorer.setMode('walk'));button('Fly',()=>explorer.setMode('fly'));shots.forEach(s=>button(s.name,()=>explorer.shot(s)));
button('Day / Night',()=>{setNight(night=!night);frame=0;renderer.shadowMap.needsUpdate=true});
button('Map 1',()=>location.search='');
const hud=document.body.appendChild(document.createElement('div'));
hud.style.cssText='position:fixed;right:8px;bottom:12vh;max-width:70vw;background:#0008;color:#fff;padding:4px 8px;border-radius:6px;pointer-events:none';
const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();setTimeout(()=>document.getElementById('hint').hidden=true,8000);
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  explorer.update(Math.min(clock.getDelta(),.05));
  const here=regionAt(camera.position.x,camera.position.z), all=frame++<2||camera.position.y>35; // first frames draw all for shadows
  for(const id in areas)areas[id].visible=all||near[here].has(+id);
  renderer.render(scene,camera);
  frames++;const now=performance.now();
  if(now-since>1000){const r=L.regions.find(r=>r.id===here);
    hud.textContent=`${r.name}: ${r.objective} · ${Math.round(frames*1000/(now-since))} fps · ${Math.round(renderer.info.render.triangles/1000)}k triangles`;frames=0;since=now}
});
