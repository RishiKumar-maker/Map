// Places with a purpose. Each has a sign, its own props and a task for the visitor.
import * as THREE from 'three';
import {M} from './materials.js';
import {kit,temple} from './kit.js';
import {lantern} from './temple-complex.js';
const cyl=(K,r,h,mat,x,y,z)=>K.add(new THREE.CylinderGeometry(r,r,h,10),mat,x,y,z);
const base=(h,id='H')=>temple({id,x:0,y:0,z:0,w:16,d:12,h});
const blank=()=>new THREE.Group();
function sign(K,kanji,label,bg,y,z){
  const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,256,96);g.strokeStyle='#d9ab3f';g.lineWidth=7;g.strokeRect(4,4,248,88);
  g.fillStyle='#fff8e8';g.textAlign='center';g.font='bold 46px serif';g.fillText(kanji,128,52);g.font='bold 22px sans-serif';g.fillText(label,128,82);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  K.add(new THREE.PlaneGeometry(6.4,2.4),new THREE.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:.3}),0,y,z);
}
const noren=(K,mat,z)=>{for(let i=-2;i<=2;i++)K.box(.9,1.2,.08,mat,i,3.4,z)};
const banner=(K,x,z,mat)=>{cyl(K,.1,8,M.wood,x,4,z);K.box(1.3,5,.08,mat,x+.75,5.2,z)};
const posts=(K,w,d,h)=>{for(const x of[-w,-w/3,w/3,w])for(const z of[-d,d])cyl(K,.25,h,M.wood,x,h/2,z)};
function build(make,draw){const g=make();draw(kit(g));return g}
export const SERVICES={
  ramen:{area:8,name:'Ramen shop',task:'Eat a warm bowl',make:()=>build(()=>base(10),K=>{
    noren(K,M.vermilion,4.9);sign(K,'麺','RAMEN','#8e1f14',5.6,6.6);K.box(9,1.1,1,M.wood2,0,1.1,6.2);
    for(let i=-3;i<=3;i+=2){cyl(K,.45,.8,M.wood,i*1.2,.9,7.6);cyl(K,.4,.3,M.plaster,i*1.2,1.8,6.2)}
    for(const x of[-5.5,-4,4,5.5])lantern(K,x,3.8,6.4,.55)})},
  market:{area:8,name:'Market hall',task:'Buy food for the journey',make:()=>build(blank,K=>{
    posts(K,8,5,5);K.roof(5.2,10,7,5,0,3.6,8,5);sign(K,'市','MARKET','#7a4a12',4.2,6.8);
    for(const x of[-5.4,0,5.4])for(const z of[-3,3]){K.box(4,1,1.8,M.wood2,x,.6,z);
      for(let i=-1;i<=1;i++)K.box(.9,.6,.9,[M.gold,M.vermilion,M.bush][i+1],x+i*1.2,1.4,z)}})},
  guild:{area:2,name:'Guild hall',task:'Take a quest from the board',make:()=>build(()=>base(15,'R1'),K=>{
    sign(K,'組','GUILD','#4a2a7a',5,7);banner(K,-8,6,M.indigo);banner(K,6.5,6,M.indigo);
    for(const x of[3,6.4])cyl(K,.15,3.4,M.wood,x,1.7,7.5);K.box(4,2.4,.2,M.wood2,4.7,2.3,7.5);
    for(let i=0;i<6;i++)K.box(.8,.7,.05,M.plaster,3.5+(i%3)*1.2,1.8+Math.floor(i/3),7.65)})},
  clinic:{area:2,name:"Healer's house",task:'Get herbs and rest',make:()=>build(()=>base(9),K=>{
    sign(K,'薬','HEALER','#1f6a4a',5,6.4);noren(K,M.plaster,4.9);
    for(const x of[4,8])cyl(K,.12,3,M.wood,x,1.5,6.5);K.box(4.2,.15,.15,M.wood,6,3,6.5);
    for(let i=0;i<5;i++)K.add(new THREE.ConeGeometry(.35,1.1,6),M.bush,4.5+i*.75,2.3,6.5);K.box(3,.5,1,M.wood2,-5,.6,6.5)})},
  dojo:{area:6,name:'Samurai hall',task:'Train with the guards',make:()=>build(()=>base(11),K=>{
    sign(K,'武','SAMURAI HALL','#1c2440',5.8,6.6);banner(K,-8,6,M.vermilion);banner(K,6.8,6,M.vermilion);
    K.box(4,.2,.2,M.wood,-4.5,2,7);for(let i=0;i<6;i++)cyl(K,.08,3.2,M.wood2,-6+i*.6,1.6,7.1);
    for(const x of[3,5]){cyl(K,.3,2.2,M.wood,x,1.1,8);K.box(1.6,.2,.2,M.wood2,x,1.8,8)}})},
  smithy:{area:6,name:'Blacksmith',task:'Sharpen your blade',make:()=>build(blank,K=>{
    K.box(12,4.5,.5,M.wood2,0,2.25,-4);for(const x of[-6,6])K.box(.5,4.5,8,M.wood2,x,2.25,0);
    K.roof(5,8,6,3,0,3.2,6,4);sign(K,'鍛','BLACKSMITH','#2b2b2b',4,5.6);
    K.box(3,1.4,2.4,M.stone,-3,.7,-1.5);K.box(2,.4,1.6,M.window_glow,-3,1.6,-1.5);K.box(1.6,9,1.6,M.stone,-3,4.5,-3);
    K.box(.8,.8,.8,M.wood,2,.4,1);K.box(1.8,.5,.7,M.ridge,2,1.05,1)})},
  inn:{area:1,name:'Travellers inn',task:'Sleep until morning or night',make:()=>build(()=>base(15,'R1'),K=>{
    sign(K,'宿','INN','#6a3a1e',5,7);noren(K,M.indigo,4.9);for(let x=-7;x<=7;x+=2.8)lantern(K,x,3.9,6.8,.45)})},
  stable:{area:1,name:'Stable',task:'Borrow a horse',make:()=>build(blank,K=>{
    posts(K,7,4,4);K.roof(4.2,8.6,5.8,5,0,2.8,7,4);sign(K,'厩','STABLE','#5a4320',3.5,5.4);
    for(const x of[-2.4,2.4])K.box(.3,1.6,7,M.wood2,x,.8,0);for(const x of[-5,0,5])K.box(2,1,1.4,M.thatch,x,.5,-2.6);K.box(3,.8,1,M.wood,4.5,.4,3)})},
  bathhouse:{area:5,name:'Bathhouse',task:'Soak in the hot spring',make:()=>build(()=>base(10),K=>{
    sign(K,'湯','BATHHOUSE','#1f5a7a',5.6,6.6);noren(K,M.indigo,4.9);K.box(1.8,15,1.8,M.stone,-6,7.5,-3);K.box(2.3,.5,2.3,M.ridge,-6,15.2,-3)})},
  school:{area:5,name:'School',task:'Learn a brush character',make:()=>build(()=>base(9),K=>{
    sign(K,'学','SCHOOL','#2d4a2a',5,6.4);for(const x of[-5,-2.5,2.5,5]){K.box(1.8,.2,1,M.wood2,x,.9,7);K.box(.8,.04,.6,M.plaster,x,1.03,7)}})},
  brewery:{area:7,name:'Sake brewery',task:'Carry a barrel to the shrine',make:()=>build(()=>base(10),K=>{
    sign(K,'酒','SAKE','#6b1f2a',5.6,6.6);for(const [x,y] of[[4,0],[5.6,0],[7.2,0],[4.8,1],[6.4,1],[5.6,2]]){cyl(K,.75,1.4,M.plaster,x,.7+y*1.4,6.8);cyl(K,.78,.2,M.vermilion,x,.7+y*1.4,6.8)}})},
  theatre:{area:7,name:'Noh theatre',task:'Watch the evening play',make:()=>build(blank,K=>{
    K.box(13,1.2,10,M.wood2,0,.6,0);for(const x of[-6,6])for(const z of[-4.5,4.5])cyl(K,.35,6,M.wood,x,4.2,z);
    K.roof(7.4,8.5,7,3,0,4,6,4.5);K.box(12,5,.3,M.thatch,0,3.7,-4.6);sign(K,'能','THEATRE','#3a2a1a',6.2,5.3);
    for(const x of[-3,0,3])K.add(new THREE.ConeGeometry(1.2,3,8).scale(1,1,.1),M.pine,x,3.4,-4.35)})}
};
