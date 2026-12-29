// Map 2 blockout: organic areas, curved walls, only the current area and its neighbours drawn.
import * as THREE from 'three';
import {M} from './materials.js';
import {enhance,worldUV} from './pbr.js';
import {createWater} from './water.js';
import {createRig} from './lighting.js';
import {temple} from './kit.js';
import {greatBridge} from './great-bridge.js';
import {smallBridge} from './village.js';
import {mergeStatic} from './merge.js';
import {createSakura} from './vegetation.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {KINDS,SIZE} from './kinds.js';
import {SERVICES} from './services.js';
import {createSurface} from './surface.js';
import {rock,pine,bamboo,mountains,koi} from './nature.js';
import {createAir} from './air.js';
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
// each area has its own mix of structures
const MIX={1:['machiya','shop','kura'],2:['teahouse','azumaya','shop'],5:['azumaya','teahouse','shrine'],6:['minka','kura','machiya','minka'],
  7:['teahouse','minka','azumaya'],8:['stall','machiya','yagura','shop','stall']};
const REPLACE={townhouse:'machiya',storehouse:'kura',teahouse:'teahouse',shrine:'shrine',house:'minka'};
const byKind={}, count={}, extra=[];
// one of each service, in a fitting area where possible; the rest are ordinary buildings
const slot=new Map(), places=[];
for(const [key,v] of Object.entries(SERVICES)){const open=L.houses.filter(h=>!slot.has(h)), h=open.find(h=>h[3]===v.area)||open[0];
  if(h){slot.set(h,key);places.push({x:h[0],z:h[1],name:v.name,task:v.task});KINDS[key]=v.make;SIZE[key]=[15,11]}}
for(const h of L.houses){const mix=MIX[h[3]]||['shrine','kura'], n=count[h[3]]=(count[h[3]]||0)+1, name=slot.get(h)||mix[n%mix.length];
  (byKind[name]??=[]).push(h);extra.push({x:h[0],z:h[1],rot:h[2],w:SIZE[name][0],d:SIZE[name][1],type:'house'})}
for(const b of L.buildings)if(REPLACE[b.type])(byKind[REPLACE[b.type]]??=[]).push([b.x,b.z,b.rot,b.region]);
const blocks=[...L.buildings,...extra];
function solid(x,z){
  for(let i=-10;i<=10;i+=10)for(let j=-10;j<=10;j+=10)for(const s of cells.get(key(x+i,z+j))||[])if(dist(x,z,s)<.9)return true;
  if(trees.some(([a,c])=>Math.hypot(x-a,z-c)<3.4))return true;
  return blocks.some(b=>{const [lx,lz]=local(x,z,b,yaw(b));return Math.abs(lx)<b.w/2&&Math.abs(lz)<b.d/2&&!((b.type==='gate'||b.type==='sanmon')&&Math.abs(lx)<3)});
}
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,1,.3,1500);
const sunRule={compass_deg:255,elevation_deg:20};
const setNight=enhance(renderer,scene,createRig(scene,{sun:sunRule,moon:{compass_deg:14,elevation_deg:17}}));
const add=o=>{scene.add(o);return o};
// ground with painted paths, water and distant mountains
const geo=new THREE.PlaneGeometry(400,400,220,220).rotateX(-PI/2), p=geo.attributes.position, col=[], c=new THREE.Color();
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=ground(x,z);p.setY(i,h);
  c.set(h<-1?'#5d5344':L.paths.some(l=>dist(x,z,l)<2.6)?'#c4a878':h>1?'#6f8c4c':'#83a05c');col.push(c.r,c.g,c.b)}
geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();worldUV(geo,5);
add(new THREE.Mesh(geo,M.ground)).receiveShadow=true;
const water=createWater({rules:{sun:sunRule},waterfall:[196,52],canal:L.canal},256);add(water.group);water.group.children[0].visible=false;
const phone=matchMedia('(pointer:coarse)').matches, surface=createSurface(phone?384:768);add(surface.mesh);
const fish=koi([...L.ponds_xzr,[L.bridges[0].x,L.bridges[0].z,11]]);add(fish.mesh);
const air=createAir(L,sunRule,{compass_deg:14,elevation_deg:17},phone);add(air.group);
add(new THREE.Mesh(new THREE.CircleGeometry(900,48).rotateX(-PI/2),M.outer)).position.y=-3;
add(mountains());
// walls: two instanced meshes for every segment
const o=new THREE.Object3D(), H=L.wall_height;
const instanced=(g,mat,n)=>{const m=add(new THREE.InstancedMesh(g,mat,n));m.castShadow=m.receiveShadow=true;return m};
const unit=new THREE.BoxGeometry(1,1,1), body=instanced(unit,M.plaster,L.walls.length), cap=instanced(unit,M.ridge,L.walls.length);
L.walls.forEach(([[ax,az],[bx,bz]],i)=>{const x=(ax+bx)/2,z=(az+bz)/2,y=ground(x,z),len=Math.hypot(bx-ax,bz-az);
  o.rotation.set(0,Math.atan2(bx-ax,bz-az),0);
  o.position.set(x,y+H/2,z);o.scale.set(1.1,H,len+.4);o.updateMatrix();body.setMatrixAt(i,o.matrix);
  o.position.y=y+H+.2;o.scale.set(2.1,.45,len+.6);o.updateMatrix();cap.setMatrixAt(i,o.matrix)});
const foot=instanced(unit,M.stone,L.walls.length), posts=instanced(unit,M.wood2,Math.ceil(L.walls.length/3));
L.walls.forEach(([[ax,az],[bx,bz]],i)=>{const x=(ax+bx)/2,z=(az+bz)/2,y=ground(x,z),len=Math.hypot(bx-ax,bz-az);
  o.rotation.set(0,Math.atan2(bx-ax,bz-az),0);o.position.set(x,y+.8,z);o.scale.set(1.7,1.6,len+.5);o.updateMatrix();foot.setMatrixAt(i,o.matrix);
  if(i%3===0){o.position.set(ax,ground(ax,az)+H/2+.3,az);o.scale.set(1.8,H+.6,1);o.updateMatrix();posts.setMatrixAt(i/3,o.matrix)}});
// buildings, merged per area so a whole area can be switched off
const ID={gate:'GATE',sanmon:'SANMON',great_hall:'HALL',pagoda:'PAGODA',residence:'R1',pavilion:'PAV'};
const areas=Object.fromEntries(L.regions.map(r=>[r.id,new THREE.Group()])), landmarks=new THREE.Group();
for(const b of L.buildings){if(REPLACE[b.type])continue;const g=temple({...b,id:ID[b.type]||'H',y:ground(b.x,b.z)});g.rotation.y=yaw(b);
  (['sanmon','great_hall','pagoda','stilt_hall'].includes(b.type)?landmarks:areas[b.region]).add(g)}
for(const g of[landmarks,...Object.values(areas)])add(mergeStatic(g));
for(const b of L.bridges){const g=(b.id==='GREAT'?greatBridge:smallBridge)(b);g.rotation.y=b.rot*PI/180;add(mergeStatic(g))}
// giant cherry trees: the detailed system, grown with extra blossom clusters
const sakura=createSakura({sakura:L.giant_sakura,hero_weeping_sakura:L.weeping_sakura,sakura_scale:3.4},{height:ground});add(sakura.group);
// repeated things are built once and copied, one batch per area
const items=[];
function scatter(g,mat,list,detail=0){
  for(const r of L.regions){const mine=list.filter(i=>i[3]===r.id);if(!mine.length)continue;
    const m=instanced(g,mat,mine.length);m.userData={area:r.id,detail};
    mine.forEach(([x,z,turn],i)=>{o.position.set(x,ground(x,z),z);o.rotation.set(0,turn*PI/180,0);o.scale.setScalar(1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
    items.push(m)}
}
for(const [name,list] of Object.entries(byKind)){const proto=mergeStatic(KINDS[name]());
  for(const m of proto.children)if(m.isMesh)scatter(m.geometry,m.material,list,m.userData.detail)}
// rows of torii gates on the climbs to the pagoda and cliff hall
const gatesAt=[];
for(const p of L.paths)for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],dx=p[i][0]-ax,dz=p[i][1]-az,len=Math.hypot(dx,dz);
  for(let d=4;d<len;d+=6){const x=ax+dx*d/len,z=az+dz*d/len,r=regionAt(x,z);
    if((r===4||r===9)&&dist(x,z,L.canal.path)>12&&!L.buildings.some(b=>Math.hypot(x-b.x,z-b.z)<Math.hypot(b.w,b.d)/2+3))gatesAt.push([x,z,Math.atan2(dx,dz)*180/PI,r])}}
for(const m of mergeStatic(KINDS.torii()).children)scatter(m.geometry,m.material,gatesAt,m.userData.detail);
// one water mill with a turning wheel beside the canal
let wheel=null;
for(let i=1;i<L.canal.path.length&&!wheel;i++){const [ax,az]=L.canal.path[i-1],[bx,bz]=L.canal.path[i],len=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/len,nz=(bx-ax)/len;
  for(const t of[.5,.3,.7])for(const side of[1,-1]){if(wheel)break;
    const cx=ax+(bx-ax)*t,cz=az+(bz-az)*t,x=cx+nx*14*side,z=cz+nz*14*side;
    if(L.bridges.some(b=>Math.hypot(cx-b.x,cz-b.z)<24)||L.paths.some(p=>dist(x,z,p)<9)||blocks.some(b=>Math.hypot(x-b.x,z-b.z)<13))continue;
    const hut=KINDS.shop();hut.position.set(x,ground(x,z),z);hut.rotation.y=Math.atan2(-nx*side,-nz*side);add(mergeStatic(hut));
    blocks.push({x,z,rot:hut.rotation.y*180/PI,w:14,d:11,type:'house'});
    wheel=new THREE.Group();const part=(g,x,y,z,a=0)=>{const q=new THREE.Mesh(g,M.wood);q.position.set(x,y,z);q.rotation.x=a;q.castShadow=true;wheel.add(q)};
    for(const s of[-.8,.8])part(new THREE.TorusGeometry(4,.22,8,32).rotateY(PI/2),s,0,0);
    for(let k=0;k<12;k++){const a=k*PI/6;part(new THREE.BoxGeometry(1.9,.14,1.1),0,Math.cos(a)*4.1,Math.sin(a)*4.1,a+PI/2);if(k<6)part(new THREE.BoxGeometry(.25,8,.25),0,0,0,a)}
    wheel.position.set(cx+nx*4.6*side,2.6,cz+nz*4.6*side);wheel.rotation.order='YXZ';wheel.rotation.y=Math.atan2(bx-ax,bz-az);add(wheel)}}
const cone=(r,h,n,x,y,z)=>new THREE.ConeGeometry(r,h,n).translate(x,y,z), many=(n,f)=>mergeGeometries(Array.from({length:n},(_,i)=>f(i)));
const tree=pine(), cane=bamboo(), leaf=M.bush.clone();leaf.side=THREE.DoubleSide;
scatter(tree.wood,M.bark,L.pines,1);scatter(tree.leaves,M.pine,L.pines);
scatter(cane.wood,M.bush,L.bamboo);scatter(cane.leaves,leaf,L.bamboo);
scatter(rock(1,1.5,1,1.5).translate(0,.7,0),M.bush,L.shrubs);
// rocks edge the water, stepping stones pave the paths
const stones=[[],[],[]], slabs=[], P=L.canal.path, W=L.canal.width/2;
const clearOfBridges=(x,z)=>L.bridges.every(b=>Math.hypot(x-b.x,z-b.z)>b.width/2+4);
let n=0;const lay=(x,z)=>{if(clearOfBridges(x,z))stones[n%3].push([x,z,n*137%360,regionAt(x,z)]);n++};
for(let i=1;i<P.length;i++){const [ax,az]=P[i-1],dx=P[i][0]-ax,dz=P[i][1]-az,len=Math.hypot(dx,dz);
  for(let d=0;d<len;d+=2.2)for(const s of[-1,1]){const off=(W-.4+(n%4)*.15)*s;lay(ax+dx*d/len-dz/len*off,az+dz*d/len+dx/len*off)}}
for(const [cx,cz,r] of L.ponds_xzr)for(let a=0;a<6.28;a+=2.2/r)lay(cx+Math.cos(a)*(r-.4),cz+Math.sin(a)*(r-.4));
stones.forEach((list,i)=>scatter(rock(i*2+2,1.4,.95,1.4).translate(0,.8,0),M.rock,list));
for(const p of L.paths)for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],dx=p[i][0]-ax,dz=p[i][1]-az,len=Math.hypot(dx,dz);
  for(let d=0;d<len;d+=1.7){const side=Math.sin(d*3+i)*.9,x=ax+dx*d/len-dz/len*side,z=az+dz*d/len+dx/len*side;
    if(ground(x,z)>-1&&height(x,z)===ground(x,z))slabs.push([x,z,(d*97)%360,regionAt(x,z)])}}
scatter(new THREE.CylinderGeometry(.95,1.05,.16,7).translate(0,.05,0),M.paving,slabs,1);
scatter(new THREE.BoxGeometry(14,.2,10).translate(0,.1,0),M.moss,L.paddies);
scatter(many(54,i=>cone(.22,.6,4,-5.6+(i%9)*1.4,.5,-3.75+Math.floor(i/9)*1.5)),M.bush,L.paddies,1);
scatter(mergeGeometries([new THREE.CylinderGeometry(.2,.3,1.1,6).translate(0,.55,0),cone(.7,.45,6,0,1.77,0)]),M.rock,L.lamps,1);
scatter(new THREE.BoxGeometry(.45,.45,.45).translate(0,1.32,0),M.window_glow,L.lamps);
// which areas touch which
const near=Object.fromEntries(L.regions.map(r=>[r.id,new Set([r.id])]));
for(let x=-198;x<196;x+=4)for(let z=-198;z<196;z+=4){const a=regionAt(x,z),b=regionAt(x+4,z),d=regionAt(x,z+4);near[a].add(b).add(d);near[b].add(a);near[d].add(a)}
const great=L.bridges.find(b=>b.id==='GREAT')||{x:0,z:12};
const shots=[{name:'Gate',pos:[0,1.7,197],look:[0,10,0]},{name:'Great bridge',pos:[great.x+18,1.7,great.z+28],look:[great.x,5,great.z]},
  {name:'Temple',pos:[-2,1.7,-30],look:[-6,30,-156]},{name:'Overview',pos:[0,250,260],look:[0,0,-10]}];
const explorer=createExplorer(camera,renderer.domElement,{rules:{spawn:[0,197]},buildings:[],sakura:[],hero_weeping_sakura:[999,999]},{height,solid});
const ui=document.getElementById('ui'), button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();b.blur()};ui.append(b)};
let night=false,frame=0,frames=0,since=performance.now();
button('Walk',()=>explorer.setMode('walk'));button('Fly',()=>explorer.setMode('fly'));shots.forEach(s=>button(s.name,()=>explorer.shot(s)));
button('Day / Night',()=>{setNight(night=!night,surface);air.night(night);frame=0;renderer.shadowMap.needsUpdate=true});
button('Map 1',()=>location.search='');
const hud=document.body.appendChild(document.createElement('div'));
hud.style.cssText='position:fixed;right:8px;bottom:12vh;max-width:70vw;background:#0008;color:#fff;padding:4px 8px;border-radius:6px;pointer-events:none';
const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.userData.fov=camera.fov=Math.min(60,Math.max(38,2*Math.atan(.84/camera.aspect)*180/Math.PI));camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();setTimeout(()=>document.getElementById('hint').hidden=true,8000);
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{
  const dt=Math.min(clock.getDelta(),.05);explorer.update(dt);water.update(dt);surface.update(dt);fish.update(dt);air.update(dt);sakura.update(dt,camera);if(wheel)wheel.rotation.x+=dt*.6;
  const here=regionAt(camera.position.x,camera.position.z), all=frame++<2||camera.position.y>35; // first frames draw all for shadows
  for(const id in areas)areas[id].visible=all||near[here].has(+id);
  for(const m of items){const u=m.userData;m.visible=all||u.area===here||(!u.detail&&near[here].has(u.area))}
  renderer.render(scene,camera);
  frames++;const now=performance.now();
  if(now-since>1000){const r=L.regions.find(r=>r.id===here);
    const q=places.find(q=>Math.hypot(camera.position.x-q.x,camera.position.z-q.z)<18);
    hud.textContent=`${q?q.name+': '+q.task:r.name+': '+r.objective} · ${Math.round(frames*1000/(now-since))} fps · ${Math.round(renderer.info.render.triangles/1000)}k triangles`;frames=0;since=now}
});
