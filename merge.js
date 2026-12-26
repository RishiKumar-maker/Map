import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// One draw call per material per model, keeping each model as its own named group.
export function mergeStatic(root){
  root.updateMatrixWorld(true);
  const inv=root.matrixWorld.clone().invert(), sets=new Map(), old=[];
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;
    const key=o.material.uuid+o.castShadow;
    if(!sets.has(key))sets.set(key,{mat:o.material,cast:o.castShadow,geos:[]});
    sets.get(key).geos.push(o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));old.push(o)});
  old.forEach(o=>o.removeFromParent());
  for(const {mat,cast,geos} of sets.values()){const m=new THREE.Mesh(mergeGeometries(geos),mat);m.castShadow=cast;m.receiveShadow=true;root.add(m)}
  return root;
}
