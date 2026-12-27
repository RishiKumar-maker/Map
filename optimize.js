// Speed without removing anything: cull by zone, and make the water reflection cheaper.
import * as THREE from 'three';
const zone=(x,z,s)=>Math.floor(x/s)+','+Math.floor(z/s);
const push=(map,key,...v)=>(map.get(key)||map.set(key,[]).get(key)).push(...v);
// split a big merged mesh into zones that share its vertex buffers
function splitMesh(mesh,size){
  const geo=mesh.geometry, pos=geo.attributes.position, idx=geo.index.array, zones=new Map(), v=new THREE.Vector3();
  for(let i=0;i<idx.length;i+=3)push(zones,zone(pos.getX(idx[i]),pos.getZ(idx[i]),size),idx[i],idx[i+1],idx[i+2]);
  for(const list of zones.values()){
    const part=new THREE.BufferGeometry(), box=new THREE.Box3();
    for(const name in geo.attributes)part.setAttribute(name,geo.attributes[name]);
    part.setIndex(list);
    for(const i of list)box.expandByPoint(v.fromBufferAttribute(pos,i));
    part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());part.boundingBox=box;
    const piece=mesh.clone();piece.geometry=part;mesh.parent.add(piece);
  }
  mesh.removeFromParent();
}
function splitInstances(mesh,size){
  const zones=new Map(), m=new THREE.Matrix4(), c=new THREE.Color();
  for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);push(zones,zone(m.elements[12],m.elements[14],size),i)}
  for(const ids of zones.values()){
    const part=new THREE.InstancedMesh(mesh.geometry,mesh.material,ids.length);
    ids.forEach((id,j)=>{mesh.getMatrixAt(id,m);part.setMatrixAt(j,m);if(mesh.instanceColor){mesh.getColorAt(id,c);part.setColorAt(j,c)}});
    part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow;part.userData={...mesh.userData};
    part.computeBoundingSphere();mesh.parent.add(part);
  }
  mesh.removeFromParent();
}
// how far each kind of small thing stays visible, in metres
const REACH={flower:90,bush:90,moss:130,rock:140,wood:120,ridge:120,bark:180,sakura_fallen:55};
const LIMIT=[0,150,60]; // by size class from merge.js
export const reflection={every:2};
export function optimise(scene,batch,details,water,sakura,canal,screens=[]){
  const roots=[batch,details,sakura.group], meshes=[], instanced=[];
  for(const root of roots)root.traverse(o=>{
    if(o.isInstancedMesh){const name=o.material.name;
      if(root===sakura.group?(name==='bark'||name==='sakura_fallen'):(o.count>300||(REACH[name]&&o.count>24)))instanced.push(o)}
    else if(root===batch&&o.isMesh&&o.geometry.index&&(o.userData.detail||o.geometry.index.count>6000))meshes.push(o)});
  meshes.forEach(o=>splitMesh(o,60));instanced.forEach(o=>splitInstances(o,80));
  const culled=[];
  for(const root of roots){root.updateMatrixWorld(true);root.traverse(o=>{
    if(!o.isMesh||o.material.name==='koi'||o.material.name==='sakura_falling')return;
    const reach=(o.isInstancedMesh?REACH[o.material.name]:LIMIT[o.userData.detail||0])||Infinity;
    const owner=o.isInstancedMesh?o:o.geometry;if(!owner.boundingBox)owner.computeBoundingBox();
    const box=owner.boundingBox.clone().applyMatrix4(o.matrixWorld);
    culled.push({o,reach,box,s:box.getBoundingSphere(new THREE.Sphere()),hidden:false});
    if(reach<Infinity)o.userData.noReflect=true})}
  batch.traverse(o=>o.matrixAutoUpdate=false);
  scene.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=4});

  const hidden=[];scene.traverse(o=>{if(o.userData.noReflect)hidden.push(o)});
  const mirror=water.onBeforeRender, last=new THREE.Matrix4(), wet=[...canal,[-98,8],[130,-18]];let frame=0;
  water.onBeforeRender=function(renderer,sc,camera){
    this.material.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    let near=1e9;for(const [x,z] of wet)near=Math.min(near,Math.hypot(camera.position.x-x,camera.position.z-z));
    // far from water the reflection is a few pixels, so refresh it rarely
    if(frame++%(near>100?45:reflection.every*(last.equals(camera.matrixWorld)?2:1)))return;
    last.copy(camera.matrixWorld);
    for(const o of hidden){o.userData.was=o.visible;o.visible=false}sakura.reflection(true);
    mirror.call(this,renderer,sc,camera);
    sakura.reflection(false);for(const o of hidden)o.visible=o.userData.was;
  };
  // hidden behind a screen: all four top corners of a box are blocked by the same ridge
  const blocked=(c,[x0,z0,x1,z1,H],px,pz,top)=>{const dx=px-c.x,dz=pz-c.z,ex=x1-x0,ez=z1-z0,d=dx*ez-dz*ex;
    if(!d)return false;const t=((x0-c.x)*ez-(z0-c.z)*ex)/d, u=((x0-c.x)*dz-(z0-c.z)*dx)/d;
    return t>0&&t<1&&u>=0&&u<=1&&c.y+(top-c.y)*t<H-2};
  const occluded=(p,{min,max})=>screens.some(s=>blocked(p,s,min.x,min.z,max.y)&&blocked(p,s,max.x,min.z,max.y)&&blocked(p,s,min.x,max.z,max.y)&&blocked(p,s,max.x,max.z,max.y));
  let tick=0;
  const cull=(camera,range)=>{
    if(tick++<2){for(const c of culled)c.o.visible=true;return} // draw all at first, so shadows are complete
    const p=camera.position;
    for(const c of culled){if(tick===3||tick%6===0)c.hidden=occluded(p,c.box);
      c.o.visible=!c.hidden&&p.distanceTo(c.s.center)-c.s.radius<c.reach*range}
  };
  cull.reset=()=>{tick=0};
  return cull;
}
