// Varied structures. Each is built once, facing +Z, then copied.
import * as THREE from 'three';
import {M} from './materials.js';
import {kit,temple} from './kit.js';
const cyl=(K,r,h,mat,x,y,z)=>K.add(new THREE.CylinderGeometry(r,r,h,10),mat,x,y,z);
const base=(h,id='H',w=16,d=12)=>temple({id,x:0,y:0,z:0,w,d,h});
const blank=build=>()=>{const g=new THREE.Group();build(kit(g));return g};
const door=(K,z,h=3.4)=>K.box(2.4,h,.3,M.ridge,0,h/2+.5,z);
function torii(K,z){
  for(const x of[-3.6,3.6])cyl(K,.4,7.2,M.vermilion,x,3.6,z);
  K.box(10,.6,.7,M.vermilion,0,7,z);K.box(11.4,.5,1,M.ridge,0,7.6,z);K.box(8.6,.4,.4,M.vermilion,0,5.6,z);
}
export const KINDS={
  machiya(){const g=base(15,'R1'),K=kit(g);door(K,4.7);for(let i=-2;i<=2;i++)K.box(1,1.3,.1,M.indigo,i*1.1,4.1,5.3);return g},
  shop(){const g=base(10),K=kit(g);door(K,4.7);K.box(13,.2,3,M.indigo,0,4.4,6).rotation.x=.3;K.box(9,1,1.2,M.wood2,0,1.1,6.2);
    for(let i=-3;i<=3;i++)K.box(.8,.6,.8,i%2?M.gold:M.vermilion,i*1.2,1.9,6.2);return g},
  teahouse(){const g=base(9),K=kit(g);K.box(12,.4,3,M.wood2,0,.8,6.2);
    for(const x of[-6,6]){cyl(K,.09,3.6,M.wood,x,1.8,8);K.add(new THREE.ConeGeometry(2.5,.8,16),M.vermilion,x,3.8,8);K.box(2.6,.5,1,M.vermilion,x/2,1.2,7)}return g},
  shrine(){const g=base(9,'H',11,9),K=kit(g);torii(K,9);return g},
  kura:blank(K=>{K.box(13,1,10,M.stone,0,.5,0);K.box(12,7,9,M.plaster,0,4.5,0);K.roof(8.2,7.6,6,2.8,0,3.6,6,4.5);
    K.box(2.8,3.8,.4,M.ridge,0,2.9,4.6);K.box(1.6,1.3,.3,M.window_glow,0,6.4,4.55)}),
  minka:blank(K=>{K.box(14,4,9,M.wood2,0,2,0);for(const x of[-4.4,4.4])K.box(3,2,.2,M.window_glow,x,2.4,4.55);door(K,4.6,3);
    K.add(new THREE.CylinderGeometry(.09,.707,1,4).rotateY(Math.PI/4).scale(18,9,13),M.thatch,0,8.4,0);K.box(3,.7,1,M.wood,0,13,0)}),
  azumaya:blank(K=>{K.box(9,.6,9,M.stone,0,.3,0);for(const x of[-3.5,3.5])for(const z of[-3.5,3.5])cyl(K,.3,4.8,M.vermilion,x,2.7,z);
    K.roof(5.3,6.2,6.2,0,0,3.4,3.5,3.5);K.box(.8,1.1,.8,M.window_glow,0,4.2,0)}),
  yagura:blank(K=>{for(const x of[-3,3])for(const z of[-3,3])cyl(K,.35,15,M.wood,x,7.5,z);
    for(const y of[4,8])for(const s of[-3,3]){K.box(6,.3,.3,M.wood2,0,y,s);K.box(.3,.3,6,M.wood2,s,y,0)}
    K.box(8,.4,8,M.wood2,0,11,0);for(const s of[-4,4]){K.box(8,.15,.15,M.vermilion,0,12.3,s);K.box(.15,.15,8,M.vermilion,s,12.3,0)}
    K.roof(14.6,5.6,5.6,1.2,0,3.2,3,3)}),
  stall:blank(K=>{for(const x of[-3,3])for(const z of[-1.8,1.8])cyl(K,.15,3.4,M.wood,x,1.7,z);
    K.box(7.6,.25,4.8,M.vermilion,0,3.6,0).rotation.x=.15;K.box(6,1.1,1.6,M.wood2,0,.55,.8);
    for(let i=-2;i<=2;i++)K.box(.7,.6,.7,i%2?M.gold:M.indigo,i*1.1,1.4,.8)}),
  torii:blank(K=>torii(K,0))
};
export const SIZE={machiya:[16,12],shop:[14,11],teahouse:[14,11],shrine:[11,9],kura:[13,10],minka:[15,10],azumaya:[8,8],yagura:[7,7],stall:[7,4]};
