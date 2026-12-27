import * as THREE from 'three';
import {M} from './materials.js';
import {createSky,direction} from './sky.js';
export function createRig(scene,rules){
  const s=rules.sun, sky=createSky(rules);scene.add(sky.group);
  scene.background=new THREE.Color();scene.fog=new THREE.Fog(0,220,1100);
  const hemi=new THREE.HemisphereLight(), sun=new THREE.DirectionalLight(), a=s.compass_deg*Math.PI/180, e=s.elevation_deg*Math.PI/180;
  sun.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)).multiplyScalar(350);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.001;sun.shadow.normalBias=.3;
  Object.assign(sun.shadow.camera,{left:-220,right:220,top:220,bottom:-220,far:800});
  // only three real lights at night, to stay fast on phones
  const warm=[[0,9,40,220],[0,14,-18,500],[0,28,-94,900]].map(([x,y,z,power])=>{const l=new THREE.PointLight('#ffad55',0,90);l.position.set(x,y,z);l.userData.power=power;scene.add(l);return l});
  function setNight(night,water){
    scene.background.set(night?'#152044':'#f3cdb4');scene.fog.color.copy(scene.background);
    hemi.color.set(night?'#7189cc':'#cfe0ff');hemi.groundColor.set(night?'#2a2433':'#6b5a40');hemi.intensity=night?.8:1.4;
    sun.color.set(night?'#90a8ea':'#ffd3a0');sun.intensity=night?.7:2.6;
    warm.forEach(l=>{l.visible=night;l.intensity=night?l.userData.power:0});
    M.window_glow.emissiveIntensity=night?1.5:.2;
    M.far1.color.set(night?'#19243d':'#6d7f78');M.far2.color.set(night?'#232e50':'#8d98a6');
    water?.group.children[0].material.uniforms.sunColor.value.set(night?'#5a6fb0':'#ffd3a0');
    sky.sun.visible=!night;sky.moon.visible=night;
    sky.clouds.material.uniforms.color.value.set(night?'#3a4670':'#fff1ea');sky.clouds.material.uniforms.opacity.value=night?.7:.92;
    // moonlight comes from the moon's side, but higher, so the north mountains don't shade the temple
    const dir=direction(night?{compass_deg:rules.moon.compass_deg,elevation_deg:40}:rules.sun);
    sun.position.copy(dir).multiplyScalar(350);
    water?.group.children[0].material.uniforms.sunDirection.value.copy(dir);
  }
  setNight(false);scene.add(hemi,sun);
  return setNight;
}
