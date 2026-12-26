import * as THREE from 'three';
export function createTour(camera,keys){
  const curve=i=>new THREE.CatmullRomCurve3(keys.map(k=>new THREE.Vector3(...k.slice(i,i+3))),true,'centripetal');
  const path=curve(0), aim=curve(3);let t=0;
  return{on:false,
    start(){this.on=true;t=0;camera.fov=50;camera.updateProjectionMatrix();document.body.classList.add('cine')},
    stop(){this.on=false;document.body.classList.remove('cine')},
    update(dt){t=(t+dt/110)%1;camera.position.copy(path.getPoint(t));camera.lookAt(aim.getPoint(t))}};
}
