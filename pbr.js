// PBR pass: textures generated in code (colour, normal, roughness), sky reflections and tone mapping.
import * as THREE from 'three';
import {M} from './materials.js';
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(u,v,p){const x=u*p,y=v*p,i=Math.floor(x),j=Math.floor(y),a=(x-i)**2*(3-2*(x-i)),b=(y-j)**2*(3-2*(y-j)),h=(i,j)=>hash(i%p,(j%p)+p);
  return(h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b}
const fbm=(u,v,p)=>noise(u,v,p)*.6+noise(u,v,p*4)*.4, frac=x=>x-Math.floor(x);
function surface(pattern,n=256){
  const H=new Float32Array(n*n), layers=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');return{c,g,img:g.createImageData(n,n)}});
  const [color,rough,normal]=layers;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,[s,h,r]=pattern(x/n,y/n);H[i]=h;
    color.img.data.set([s*255,s*255,s*255,255],i*4);rough.img.data.set([r*255,r*255,r*255,255],i*4)}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const at=(a,b)=>H[((b+n)%n)*n+(a+n)%n], dx=(at(x+1,y)-at(x-1,y))*3, dy=(at(x,y+1)-at(x,y-1))*3, l=Math.hypot(dx,dy,1);
    normal.img.data.set([128-dx/l*127,128+dy/l*127,128+127/l,255],(y*n+x)*4)}
  const [map,roughMap,normalMap]=layers.map(({c,g,img})=>{g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t});
  map.colorSpace=THREE.SRGBColorSpace;return{map,roughMap,normalMap};
}
function dress(names,s,roughness,tile,bump=1,metalness){
  for(const name of names.split(' ')){const m=M[name];if(!m)continue;
    Object.assign(m,{map:s.map,roughnessMap:s.roughMap,normalMap:s.normalMap,roughness});m.normalScale.set(bump,bump);
    if(metalness!==undefined)m.metalness=metalness;if(tile)m.userData.tile=tile}
}
const grain=(u,v)=>noise(u,v*8,4);
dress('wood wood2 soffit',surface((u,v)=>{const g=grain(u,v),seam=frac(u*4)<.02?.6:1;return[(.78+.22*g)*seam,g*.4*seam,.75+.25*g]}),.75,2.4);
dress('vermilion trim',surface((u,v)=>{const g=grain(u,v);return[.9+.1*g,g*.15,.75+.25*noise(u,v,8)]}),.45,2,.6);
dress('plaster',surface((u,v)=>{const g=fbm(u,v,8);return[.9+.1*g,g*.4,.9+.1*g]}),.95,3,.5);
dress('stone',surface((u,v)=>{const row=Math.floor(v*4),x=u*3+hash(row,1),joint=frac(x)<.04||frac(v*4)<.06,g=fbm(u,v,10);
  return joint?[.45,0,1]:[.68+.2*hash(Math.floor(x)%3,row)+.12*g,.6+.4*g,.85+.15*g]}),.95,4,1.3);
dress('paving',surface((u,v)=>{const joint=frac(u*2+Math.floor(v*2)*.5)<.025||frac(v*2)<.025,g=fbm(u,v,12);return joint?[.6,0,1]:[.85+.15*g,.6+.2*g,.8+.2*g]}),.85,3);
dress('rock ridge',surface((u,v)=>{const g=fbm(u,v,5);return[.72+.28*g,g,.85+.15*g]}),.9,3,1.4);
dress('ground bush pine moss gravel',surface((u,v)=>{const g=fbm(u,v,16);return[.82+.18*g,g*.6,.9+.1*g]}),.95,2);
dress('bark',surface((u,v)=>{const g=noise(u,v*10,3);return[.7+.3*g,g,.85+.15*g]}),.95,2,1.4);
dress('thatch',surface((u,v)=>{const g=noise(u*12,v,4);return[.68+.32*g,g,.9+.1*g]}),1,4,1.4);
dress('indigo',surface((u,v)=>{const w=Math.sin(u*301)*Math.sin(v*301);return[.9+.1*w,.5+.5*w,.9+.1*w]}),1,1.5,.5);
const metal=surface((u,v)=>{const g=fbm(u,v,8);return[.86+.14*g,g*.3,.65+.35*g]});
dress('gold',metal,.38,1,.6,.9);dress('bronze',metal,.55,1,.8,.75);
dress('roof',surface((u,v)=>{const x=(frac(u*2)-.5)*2.3,h=Math.sqrt(Math.max(0,1-x*x)),joint=frac(v)<.07;return[joint?.55:.62+.38*h,h*(joint?.6:1),.75+.25*noise(u,v,8)]}),.55,0,1.5);
M.roof.color.set('#4a5663');
// texture coordinates in metres, projected from whichever side a face points
export function worldUV(g,tile){
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    if(y>x&&y>z)uv.setXY(i,p.getX(i)/tile,p.getZ(i)/tile);else uv.setXY(i,(x>z?p.getZ(i):p.getX(i))/tile,p.getY(i)/tile)}
}
function skyTexture(stops){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),f=g.createLinearGradient(0,0,0,256);
  stops.forEach(([at,col])=>f.addColorStop(at,col));g.fillStyle=f;g.fillRect(0,0,512,256);
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;return t}
// wraps the day/night switch so the sky gradient and reflections follow it
export function enhance(renderer,scene,setNight){
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.05;
  const day=skyTexture([[0,'#6f93cc'],[.34,'#c9bfd6'],[.5,'#f3cdb4'],[.56,'#9a8a6a'],[1,'#554a3a']]);
  const night=skyTexture([[0,'#060b20'],[.34,'#101c42'],[.5,'#152044'],[.56,'#121827'],[1,'#0a0c14']]), plain=new THREE.Color();
  const apply=(dark,water)=>{scene.background=plain;setNight(dark,water);scene.background=scene.environment=dark?night:day;scene.environmentIntensity=dark?.35:.45};
  apply(false);return apply;
}
