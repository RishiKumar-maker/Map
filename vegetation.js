import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M} from './materials.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0);
let s=7;const rnd=(a=1,b=0)=>b+(s=s*16807%2147483647)/2147483647*(a-b);
function builder(){
  const wood=[],pos=[],nor=[],uv=[],idx=[];
  const limb=(a,b,r0,r1)=>{const d=b.clone().sub(a),l=d.length();wood.push(new THREE.CylinderGeometry(r1,r0,l,5,1,true).translate(0,l/2,0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,d.normalize())).translate(a.x,a.y,a.z))};
  // a blossom card, wound both ways, with normals facing out of the crown for soft lighting
  const card=(c,w,h,mid,hang)=>{
    const u=V(rnd(1,-1),hang?0:rnd(1,-1),rnd(1,-1)).normalize(), v=hang?UP:V(rnd(1,-1),rnd(1,-1),rnd(1,-1)).cross(u).normalize();
    const n=c.clone().sub(mid).normalize().add(V(0,.6,0)).normalize(), k=pos.length/3;
    for(const [a,b] of[[0,0],[1,0],[0,1],[1,1]]){pos.push(...c.clone().addScaledVector(u,(a-.5)*w).addScaledVector(v,(b-.5)*h).toArray());nor.push(n.x,n.y,n.z);uv.push(a,b)}
    idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+1,k,k+3,k+1,k+2)};
  const done=()=>{const g=new THREE.BufferGeometry();
    for(const [name,data,size] of[['position',pos,3],['normal',nor,3],['uv',uv,2]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
    g.setIndex(idx);return[mergeGeometries(wood),g]};
  return{limb,card,done};
}
function tree(per){
  const t=builder(), top=V(rnd(.5,-.5),rnd(2.4,1.8),rnd(.5,-.5)), mid=V(0,4.5,0), spin=rnd(6);
  t.limb(V(0,-.3,0),top,.42,.28);
  for(let i=0;i<5;i++){
    const a=spin+i*1.256+rnd(.4,-.4), out=V(Math.cos(a),0,Math.sin(a));
    const knee=top.clone().addScaledVector(out,rnd(1.8,1.2)).add(V(0,rnd(1.8,1),0));
    const end=knee.clone().addScaledVector(out,rnd(2,1.2)).add(V(0,rnd(1,.2),0));
    t.limb(top,knee,.24,.15);t.limb(knee,end,.15,.06);
    for(let j=0;j<3;j++){const from=j?knee:end, tip=from.clone().add(V(rnd(1.5,-1.5),rnd(1.6,.3),rnd(1.5,-1.5)));
      t.limb(from,tip,.08,.02);
      for(let c=0;c<per;c++)t.card(tip.clone().add(V(rnd(1,-1),rnd(.7,-.7),rnd(1,-1))),rnd(1.7,1.2),rnd(1.7,1.2),mid)}
  }
  return t.done();
}
function weeping(per){
  const t=builder(), bend=V(-.3,3,.2), top=V(.6,6,0), mid=V(0,6,0);
  t.limb(V(0,-.3,0),bend,1,.75);t.limb(bend,top,.75,.5);
  for(let i=0;i<9;i++){
    const a=i*.698+rnd(.3,-.3), out=V(Math.cos(a),0,Math.sin(a));
    const knee=top.clone().addScaledVector(out,rnd(3.2,2)).add(V(0,rnd(4.5,2.5),0));
    const end=knee.clone().addScaledVector(out,rnd(3.5,2)).add(V(0,rnd(0,-1),0));
    t.limb(top,knee,.35,.2);t.limb(knee,end,.2,.05);
    for(let j=0;j<per;j++){ // hanging strands
      const p=knee.clone().lerp(end,rnd(1.15,-.2)).add(V(rnd(1.2,-1.2),rnd(.5,-.5),rnd(1.2,-1.2))), len=rnd(Math.min(7,p.y-1.5),2);
      for(let d=0;d<len;d+=.65)t.card(p.clone().add(V(rnd(.15,-.15),-d,rnd(.15,-.15))),rnd(.9,.6),.9,mid,true);
      t.card(knee.clone().add(V(rnd(1.5,-1.5),rnd(1,-.3),rnd(1.5,-1.5))),1.6,1.6,mid)}
  }
  return t.done();
}
export function createSakura(L,terrain){
  const per=matchMedia('(pointer:coarse)').matches?9:12, time={value:0};
  const group=new THREE.Group(), o=new THREE.Object3D(), color=new THREE.Color();
  const [hx,hz]=L.hero_weeping_sakura, spots=L.sakura.filter(([x,z])=>Math.hypot(x-hx,z-hz)>10), trees=[...spots,[hx,hz]];
  M.blossom.onBeforeCompile=sh=>{sh.uniforms.time=time;sh.vertexShader='uniform float time;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
    float ph=instanceMatrix[3].x+instanceMatrix[3].z, sway=max(position.y-2.,0.)*.025;
    transformed.x+=sin(time*1.3+ph+position.y)*sway;transformed.z+=cos(time+ph+position.x)*sway*.6;`)};
  const put=(x,y,z,k)=>{o.position.set(x,y,z);o.rotation.y=rnd(6.28);o.scale.setScalar(k);o.updateMatrix();return o.matrix};
  const plant=([wood,bloom],list,size)=>{
    const meshes=[new THREE.InstancedMesh(wood,M.bark,list.length),new THREE.InstancedMesh(bloom,M.blossom,list.length)];
    list.forEach(([x,z],i)=>{const mat=put(x,terrain.height(x,z),z,size());meshes.forEach(m=>m.setMatrixAt(i,mat));
      meshes[1].setColorAt(i,color.set(['#ffffff','#ffe0ea','#ffc9da','#fff4f6'][i%4]))});
    meshes.forEach(m=>{m.castShadow=true;group.add(m)})};
  for(let v=0;v<3;v++)plant(tree(per),spots.filter((_,i)=>i%3===v),()=>rnd(1.05,.75));
  plant(weeping(per),[[hx,hz]],()=>1.15);
  const pick=hero=>hero?[hx,hz]:trees[Math.floor(rnd(trees.length))];
  // fallen petals
  const fallen=new THREE.InstancedMesh(new THREE.CircleGeometry(.13,5).rotateX(-Math.PI/2),M.sakura,4500);
  for(let i=0;i<4500;i++){const [tx,tz]=pick(i<700), r=Math.sqrt(rnd())*(i<700?9:5), a=rnd(6.28), x=tx+Math.cos(a)*r, z=tz+Math.sin(a)*r;
    fallen.setMatrixAt(i,put(x,terrain.height(x,z)+.04,z,1))}
  fallen.receiveShadow=true;
  // falling petals, animated on the GPU
  const N=3000, base=new Float32Array(N*3), seed=new Float32Array(N*2);
  for(let i=0;i<N;i++){const hero=i<500,[tx,tz]=pick(hero);
    base.set([tx+rnd(5,-5),terrain.height(tx,tz),tz+rnd(5,-5)],i*3);seed.set([hero?rnd(11,6):rnd(7,4),rnd()],i*2)}
  const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(base,3)).setAttribute('seed',new THREE.BufferAttribute(seed,2));
  const falling=new THREE.Points(geo,new THREE.ShaderMaterial({uniforms:{time},
    vertexShader:`uniform float time;attribute vec2 seed;varying float v;void main(){v=seed.y;float f=fract(seed.y*7.+time*(.06+seed.y*.04));
    vec3 p=position+vec3(f*4.+sin(time+seed.y*30.)*.8,seed.x*(1.-f),cos(time*.7+seed.y*20.)*.8);
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(150./-mv.z,1.,16.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float time;varying float v;void main(){vec2 c=gl_PointCoord-.5;float a=time*2.+v*20.;c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;
    if(length(c*vec2(1.,1.8))>.5)discard;gl_FragColor=vec4(1.,.74,.82,1.);
    #include <colorspace_fragment>
    }`}));
  falling.frustumCulled=false;
  group.add(fallen,falling);
  return{group,update:dt=>time.value+=dt};
}
