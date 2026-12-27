// Sun and moon: real spheres (reusable and exportable) with soft halos, held infinitely far away.
import * as THREE from 'three';
const DIST=900;
export function direction({compass_deg,elevation_deg}){
  const a=compass_deg*Math.PI/180, e=elevation_deg*Math.PI/180;
  return new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
}
function canvas(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const radial=(g,x,y,r,stops)=>{const f=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([at,c])=>f.addColorStop(at,c));g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)};
const halo=(rgb,core)=>canvas(256,256,g=>radial(g,128,128,128,[[0,`rgba(${rgb},${core})`],[.18,`rgba(${rgb},${core*.55})`],[.5,`rgba(${rgb},${core*.14})`],[1,`rgba(${rgb},0)`]]));
const sunMap=()=>canvas(64,64,g=>{g.fillStyle='#fff3cc';g.fillRect(0,0,64,64)});
const moonMap=()=>canvas(512,256,g=>{
  let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
  g.fillStyle='#eef0f4';g.fillRect(0,0,512,256);
  for(let i=0;i<14;i++)radial(g,r()*512,50+r()*156,28+r()*45,[[0,'rgba(120,130,150,.45)'],[.6,'rgba(125,135,155,.25)'],[1,'rgba(125,135,155,0)']]); // seas
  for(let i=0;i<150;i++){const x=r()*512,y=r()*256,k=2+r()*r()*14; // craters
    radial(g,x,y,k,[[0,'rgba(140,145,160,.35)'],[.7,'rgba(150,155,170,.3)'],[.85,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']])}
});
function body(name,dir,radius,map,halos){
  const group=new THREE.Group();group.name=name;
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),new THREE.MeshBasicMaterial({name,map,fog:false})));
  for(const [size,rgb,core,additive] of halos){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:halo(rgb,core),fog:false,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
    s.scale.setScalar(size);group.add(s);
  }
  // follow whichever camera is drawing (the water mirror too), so it never gets closer
  for(const o of group.children){o.frustumCulled=false;o.renderOrder=-1;
    o.onBeforeRender=(r,scene,camera)=>{group.position.copy(camera.position).addScaledVector(dir,DIST);group.updateMatrixWorld(true)}}
  return group;
}
export function createSky(rules){
  const sun=body('sun',direction(rules.sun),22,sunMap(),[[130,'255,236,170',.95,false],[420,'255,170,90',.55,false]]);
  const moon=body('moon',direction(rules.moon),27,moonMap(),[[140,'190,208,255',.55,true],[360,'120,145,230',.3,true]]);
  const group=new THREE.Group();group.name='sky';group.add(sun,moon);
  return{group,sun,moon};
}
