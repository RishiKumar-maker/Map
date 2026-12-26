import * as THREE from 'three';
import {M} from './materials.js';
export function createSakura(L,terrain){
  let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const trees=[...L.sakura.map(p=>[...p,1]),[...L.hero_weeping_sakura,2.4]];
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.25,.45,3,6),M.bark,trees.length);
  const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4,1),M.sakura,trees.length*3);
  const o=new THREE.Object3D(), put=(mesh,i,x,y,z,k)=>{o.position.set(x,y,z);o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)};
  trees.forEach(([x,z,k],i)=>{const y=terrain.height(x,z), v=k*(.85+rnd()*.3);put(trunk,i,x,y+1.5*v,z,v);
    for(let j=0;j<3;j++)put(crown,i*3+j,x+(rnd()-.5)*3*v,y+(3.4+rnd())*v,z+(rnd()-.5)*3*v,v*(.7+rnd()*.35))});
  trunk.castShadow=crown.castShadow=true;
  return new THREE.Group().add(trunk,crown);
}
