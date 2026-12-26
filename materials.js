import * as THREE from 'three';
const m=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...o});
const far=color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
function stones(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#4a453d';g.fillRect(0,0,256,256);
  for(let y=0,i=0;y<256;y+=32)for(let x=0;x<256;){const w=Math.min(256-x,32+(++i*37)%29);g.fillStyle=`hsl(36,12%,${46+(i*13)%20}%)`;g.beginPath();g.roundRect(x+2,y+2,w-4,28,8);g.fill();x+=w}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
export const M={ground:m('#ffffff',{vertexColors:true}),stone:m('#ffffff',{map:stones()}),paving:m('#b9ae9a'),rock:m('#77736a',{flatShading:true}),
vermilion:m('#b83a27'),wood:m('#7a4a32'),roof:m('#39424a',{roughness:.6}),water:m('#3f7f8c',{roughness:.15,metalness:.2,transparent:true,opacity:.85}),
sakura:m('#f4a9c0'),bark:m('#54382c'),outer:m('#566b45'),far1:far('#6d7f78'),far2:far('#8d98a6')};
