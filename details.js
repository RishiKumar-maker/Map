import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M} from './materials.js';
import {kit} from './kit.js';
import {mergeStatic} from './merge.js';
import {bushes} from './village.js';
import {lantern} from './temple-complex.js';
const PI=Math.PI, phone=matchMedia('(pointer:coarse)').matches;
export function createDetails(L,terrain){
  let s=11;const rnd=(a=1,b=0)=>b+(s=s*16807%2147483647)/2147483647*(a-b);
  const group=new THREE.Group(), o=new THREE.Object3D(), color=new THREE.Color();
  const set=(mesh,i,x,y,z,k=1,turn=0)=>{o.position.set(x,y,z);o.scale.setScalar(k);o.rotation.set(0,turn,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)};
  const scatter=(geo,mat,items,colors)=>{const m=new THREE.InstancedMesh(geo,mat,items.length);
    items.forEach((p,i)=>{set(m,i,...p);if(colors)m.setColorAt(i,color.set(colors[i%colors.length]))});
    m.castShadow=m.receiveShadow=true;group.add(m);return m};
  const onBridge=(x,z)=>L.bridges.some(b=>Math.abs(x-b.x)<b.width/2+2&&Math.abs(z-b.z)<b.span/2+2);
  // forest on the mountains and valley edges
  const pines=[],wild=[],want=matchMedia('(pointer:coarse)').matches?1800:3000;
  for(let i=0;i<40000&&pines.length<want;i++){const x=rnd(198,-198),z=rnd(90,-198);
    if(!(Math.abs(x)>148||z<-148)||Math.hypot(x-164,z+104)<19||Math.hypot(x-144,z-8)<14||Math.sin(x*.11)+Math.cos(z*.13)<-1)continue;
    const y=terrain.height(x,z);if(y<-.5)continue;
    (i%11?pines:wild).push([x,y,z,rnd(1.35,.7),rnd(6.3)])}
  // wooded screens that hide the side areas from the approach
  for(const [x0,z0,x1,z1] of L.screens||[])for(let i=0;i<90;i++){const k=rnd(), x=x0+(x1-x0)*k+rnd(4,-4), z=z0+(z1-z0)*k+rnd(5,-5);
    (i%6?pines:wild).push([x,terrain.height(x,z)-.4,z,rnd(1.1,.6),rnd(6.3)])}
  const trunk=new THREE.CylinderGeometry(.2,.32,1.8,5).translate(0,.9,0);
  scatter(mergeGeometries([0,1,2].map(i=>new THREE.ConeGeometry(2.2-i*.5,3,7).translate(0,2.4+i*1.5,0))),M.pine,pines,['#ffffff','#cfe8c0','#a8c8b0','#eef0c0']);
  scatter(new THREE.IcosahedronGeometry(2.5,0).scale(1,.8,1).translate(0,2.9,0),M.sakura,wild,['#ffffff','#ffd6e4']);
  scatter(trunk,M.bark,[...pines,...wild]);
  // lanterns: avenue, lane and both canal banks
  const lamps=[], P=L.canal.path, R=L.canal.width/2;
  for(let z=65.5;z<150;z+=11)lamps.push([-6.2,0,z],[6.2,0,z]);
  for(let x=18;x<=120;x+=14)lamps.push([x,0,78],[-x,0,78]);
  const bank=(i,t,off)=>{const [ax,az]=P[i-1],dx=P[i][0]-ax,dz=P[i][1]-az,l=Math.hypot(dx,dz);return[ax+dx*t-dz/l*off,az+dz*t+dx/l*off]};
  for(let i=1;i<P.length;i++)for(const t of[.15,.5,.85])for(const k of[-6.8,6.8]){const [x,z]=bank(i,t,k),y=terrain.height(x,z);
    if(Math.abs(x)>16&&Math.abs(x)<150&&y>-.5&&y<1&&!onBridge(x,z))lamps.push([x,y,z])}
  scatter(new THREE.BoxGeometry(.18,1.5,.18).translate(0,.75,0),M.wood,lamps);
  scatter(new THREE.BoxGeometry(.42,.5,.42).translate(0,1.75,0),M.window_glow,lamps);
  scatter(new THREE.ConeGeometry(.48,.35,4).rotateY(PI/4).translate(0,2.17,0),M.ridge,lamps);
  // reeds and mossy rocks at the water's edge and mountain foot
  const reeds=[], rocks=[];
  for(let i=0;i<260;i++){const [x,z]=bank(1+Math.floor(rnd(P.length-1)),rnd(),(i%2?1:-1)*(R-.6));
    if(Math.abs(x)>14&&!onBridge(x,z))reeds.push([x,-.8,z,rnd(1.2,.6),rnd(6.3)])}
  for(const [cx,cz,r] of L.ponds_xzr)for(let i=0;i<55;i++){const a=rnd(6.3),x=cx+Math.cos(a)*(r-.7),z=cz+Math.sin(a)*(r-.7);
    if(x>-112)(i%4?reeds:rocks).push([x,-.75,z,rnd(1.3,.7),rnd(6.3)])}
  for(let i=0;i<220;i++){const side=i%3, x=side===2?rnd(150,-150):(side?1:-1)*rnd(156,143), z=side===2?rnd(-139,-152):rnd(50,-140);
    if(Math.hypot(x-144,z-8)>14)rocks.push([x,terrain.height(x,z),z,rnd(1.6,.4),rnd(6.3)])}
  scatter(mergeGeometries([0,1,2,3,4,5].map(i=>new THREE.ConeGeometry(.05,1.2+i%3*.35,3).translate(Math.cos(i*2.4)*.25,.6,Math.sin(i*2.4)*.25))),M.bush,reeds);
  scatter(new THREE.DodecahedronGeometry(.8).scale(1.2,.7,1),M.moss,rocks);
  // flower beds on the temple approach
  const beds=[];for(let z=3;z<24;z+=1.7)beds.push([-9.8,z],[9.8,z]);bushes(group,beds);
  // boats with a canopy and lantern
  const boats=[[-19,42.2,Math.atan2(35,-4)],[54,36.7,Math.atan2(35,-6)],[-90,22,.6]].map(([x,z,turn])=>{
    const g=new THREE.Group(), K=kit(g);
    K.box(1.5,.18,3.7,M.wood,0,0,0);
    for(const k of[-1,1]){K.box(.14,.45,3.7,M.wood2,k*.78,.2,0);
      for(const e of[-1,1])K.box(.14,.42,1.2,M.wood2,k*.44,.27,e*2.3,-k*e*.62)}
    for(const i of[-.7,.7])for(const j of[-1,.4])K.box(.08,1.2,.08,M.vermilion,i,.75,j);
    K.box(1.7,.1,1.8,M.ridge,0,1.4,-.3);lantern(K,0,.95,2.4,.2);
    g.position.set(x,-.62,z);g.rotation.y=turn;mergeStatic(g);group.add(g);return g});
  // koi swimming at the surface
  const fish=Array.from({length:30},(_,i)=>{const [cx,cz,r]=L.ponds_xzr[i%3===2?1:0];return{cx,cz,r:rnd(r*.7,3),a:rnd(6.3),v:rnd(1.2,.6)*(i%2?1:-1)}});
  const koi=scatter(mergeGeometries([new THREE.SphereGeometry(.24,8,6).scale(1,.45,2.4),new THREE.ConeGeometry(.22,.5,4).rotateX(PI/2).scale(1,.3,1).translate(0,0,-.75)]),
    M.koi,fish.map(f=>[f.cx,-.69,f.cz]),['#ff6a1f','#fff4ea','#e0351c','#ffb43a']);
  koi.frustumCulled=false;koi.castShadow=false;
  let t=0;
  const update=dt=>{t+=dt;
    fish.forEach((f,i)=>{const d=Math.sign(f.v),a=f.a+t*f.v/f.r;set(koi,i,f.cx+Math.cos(a)*f.r,-.69,f.cz+Math.sin(a)*f.r,1.2,-a+(d<0?PI:0)+Math.sin(t*5+i)*.15)});
    koi.instanceMatrix.needsUpdate=true;
    boats.forEach((b,i)=>{b.position.y=-.62+Math.sin(t*1.2+i*2)*.04;b.rotation.z=Math.sin(t*.9+i)*.02})};
  return{group,update};
}
