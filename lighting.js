import * as THREE from 'three';
export function createRig(scene,s){
  scene.background=new THREE.Color('#f3cdb4');
  scene.fog=new THREE.Fog('#f3cdb4',220,1100);
  scene.add(new THREE.HemisphereLight('#cfe0ff','#6b5a40',1.4));
  const sun=new THREE.DirectionalLight('#ffd3a0',2.6), a=s.compass_deg*Math.PI/180, e=s.elevation_deg*Math.PI/180;
  sun.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)).multiplyScalar(350);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.001;
  Object.assign(sun.shadow.camera,{left:-220,right:220,top:220,bottom:-220,far:800});
  scene.add(sun);
}
