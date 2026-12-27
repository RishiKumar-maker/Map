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
    part.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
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
export const reflection={every:2};
export function optimise(scene,batch,details,water,sakura){
  const meshes=[], instanced=[];
  for(const root of[batch,details])root.traverse(o=>{
    if(o.isInstancedMesh){if(o.count>300)instanced.push(o)}
    else if(root===batch&&o.isMesh&&o.geometry.index?.count>6000)meshes.push(o)});
  meshes.forEach(o=>splitMesh(o,110));instanced.forEach(o=>splitInstances(o,110));
  batch.updateMatrixWorld(true);batch.traverse(o=>o.matrixAutoUpdate=false);
  // sharper roof tiles and stone at glancing angles
  scene.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=4});

  // reflection: every 2nd frame (4th when the camera rests), without tiny items, with light blossom
  const hidden=[];scene.traverse(o=>{if(o.userData.noReflect)hidden.push(o)});
  const mirror=water.onBeforeRender, last=new THREE.Matrix4();let frame=0;
  water.onBeforeRender=function(renderer,sc,camera){
    this.material.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    if(frame++%(reflection.every*(last.equals(camera.matrixWorld)?2:1)))return;
    last.copy(camera.matrixWorld);
    for(const o of hidden){o.userData.was=o.visible;o.visible=false}sakura.reflection(true);
    mirror.call(this,renderer,sc,camera);
    sakura.reflection(false);for(const o of hidden)o.visible=o.userData.was;
  };
}
