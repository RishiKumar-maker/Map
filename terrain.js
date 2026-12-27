import * as THREE from 'three';
import {M} from './materials.js';
const {lerp,clamp,smoothstep}=THREE.MathUtils;
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),u=smoothstep(x-i,0,1),v=smoothstep(z-j,0,1);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
function ridged(x,z){let s=0,a=1,f=1;for(let o=0;o<4;o++){s+=a*(1-Math.abs(noise(x*f,z*f)*2-1));a*=.5;f*=2.1}return s/1.875}
function dist(x,z,line){let best=1e9;for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],dx=line[i][0]-ax,dz=line[i][1]-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz))}return best}
export function createTerrain(L){
  const P=L.canal.path,R=L.canal.width/2;
  const wet=(x,z,in_=0)=>dist(x,z,P)<R-in_||L.ponds_xzr.some(([a,b,r])=>Math.hypot(x-a,z-b)<r-in_);
  const screens=(L.screens||[]).map(([x0,z0,x1,z1,H])=>({H,line:[[x0,z0],[x1,z1]]}));
  function ground(x,z){
    if(wet(x,z))return -L.canal.depth;
    const north=clamp((-148-z)/45,0,1)*75, side=clamp((Math.abs(x)-158)/38,0,1)*clamp((90-z)/70,0,1)*40;
    let h=Math.max(north,side)*(.35+ridged(x/45,z/45)*.9);
    for(const s of screens)h=Math.max(h,s.H*clamp((8-dist(x,z,s.line))/5.5,0,1));
    return h;
  }
  const onBridge=(b,x,z,pad=0)=>Math.abs(x-b.x)<b.width/2+pad&&Math.abs(z-b.z)<b.span/2;
  function height(x,z){
    for(const b of L.bridges)if(onBridge(b,x,z))return b.rise*Math.cos(Math.PI*(z-b.z)/b.span);
    let h=ground(x,z);
    for(const [x0,z0,x1,z1,y] of L.terraces_x0z0x1z1y)if(x>=x0-.8&&x<=x1+.8&&z>=z0-.8&&z<=z1+.8)h=Math.max(h,y);
    for(const [x0,z0,y0,x1,z1,y1,w] of L.ramps){const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),t=((x-x0)*dx+(z-z0)*dz)/(l*l);
      if(t>=0&&t<=1&&Math.abs((x-x0)*dz-(z-z0)*dx)/l<w/2)h=Math.max(h,lerp(y0,y1,t))}
    return h;
  }
  const group=new THREE.Group();
  const add=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o};
  const box=(w,h,d,mat,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  // valley and mountains: tiles with a fine and a coarse level, swapped by distance
  const tiles=new THREE.Group(), c=new THREE.Color(), S=400/6, E=1.5;
  const tile=(cx,cz,n)=>{
    const geo=new THREE.PlaneGeometry(S,S,n+2,n+2).rotateX(-Math.PI/2), p=geo.attributes.position, nor=geo.attributes.normal, col=[];
    const at=i=>-S/2+Math.max(0,Math.min(n,i-1))*S/n;
    for(let k=0;k<p.count;k++){
      const i=k%(n+3), j=Math.floor(k/(n+3)), x=cx+at(i), z=cz+at(j), h=ground(x,z), skirt=i<1||j<1||i>n+1||j>n+1; // skirt hides seams
      const nx=ground(x-E,z)-ground(x+E,z), nz=ground(x,z-E)-ground(x,z+E), len=Math.hypot(nx,2*E,nz);
      p.setXYZ(k,at(i),h-(skirt?8:0),at(j));nor.setXYZ(k,nx/len,2*E/len,nz/len);
      c.set(h<-1?'#5d5344':2*E/len<.7&&(Math.abs(x)>150||z<-140)?'#77736a':h>8?'#4f6a42':L.roads.some(r=>dist(x,z,r)<3)?'#c4a878':'#83a05c').offsetHSL(0,0,(noise(x/9,z/9)-.5)*.09);
      col.push(c.r,c.g,c.b)}
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    const mesh=new THREE.Mesh(geo,M.ground);mesh.receiveShadow=true;return mesh};
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){const cx=-200+S*(i+.5), cz=-200+S*(j+.5), lod=new THREE.LOD();
    lod.position.set(cx,0,cz);lod.addLevel(tile(cx,cz,40),0);lod.addLevel(tile(cx,cz,16),130);tiles.add(lod)}
  add(new THREE.CircleGeometry(900,48).rotateX(-Math.PI/2),M.outer,0,-3,0);
  // distant ridges, lower to the south
  for(const [r,h,mat] of[[330,80,M.far1],[470,150,M.far2]]){const v=[],idx=[];
    for(let i=0;i<=160;i++){const a=i/160*Math.PI*2,x=Math.sin(a)*r,z=Math.cos(a)*r;
      v.push(x,-5,z,x,h*(1-.75*Math.max(0,Math.cos(a)))*(.15+ridged(x/90,z/90)),z);
      if(i<160){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);group.add(new THREE.Mesh(g,mat))}
  // terraces with sloped stone walls
  for(const [x0,z0,x1,z1,y,stilts] of L.terraces_x0z0x1z1y){if(stilts)continue;const w=x1-x0,d=z1-z0,g=new THREE.BoxGeometry(w,y,d),q=g.attributes.position,uv=g.attributes.uv,dim=[[d,y],[d,y],[w,d],[w,d],[w,y],[w,y]];
    for(let i=0;i<q.count;i++){if(q.getY(i)<0){q.setX(i,q.getX(i)+Math.sign(q.getX(i))*.8);q.setZ(i,q.getZ(i)+Math.sign(q.getZ(i))*.8)}
      uv.setXY(i,uv.getX(i)*dim[i>>2][0]/8,uv.getY(i)*dim[i>>2][1]/8)}
    g.computeVertexNormals();add(g,M.stone,(x0+x1)/2,y/2,(z0+z1)/2);box(w,.3,d,M.paving,(x0+x1)/2,y-.1,(z0+z1)/2)}
  // stairs, raised walkway and railings
  for(const [x0,z0,y0,x1,z1,y1,w] of L.ramps){const len=Math.hypot(x1-x0,z1-z0),walk=w<5,n=Math.ceil(walk?len:(y1-y0)/.35),dir=Math.atan2(x1-x0,z1-z0);
    for(let i=0;i<n;i++){const t=(i+.5)/n,top=lerp(y0,y1,walk?t:(i+1)/n),h=walk?.5:top-y0+.5;
      box(w,h,len/n+.05,walk?M.wood:M.paving,lerp(x0,x1,t),top-h/2,lerp(z0,z1,t)).rotation.y=dir}
    const m=Math.ceil(len/2.5);
    for(let j=0;j<=m;j++)for(const k of[-1,1]){const at=t=>[lerp(x0,x1,t)+Math.cos(dir)*k*w/2,lerp(y0,y1,t),lerp(z0,z1,t)-Math.sin(dir)*k*w/2];
      const [x,y,z]=at(j/m);box(.25,1.2,.25,M.vermilion,x,y+.6,z);
      if(walk&&j%2===0)box(.5,y,.5,M.vermilion,x,y/2,z);
      if(j<m){const [a,b,d]=at((j+.5)/m),rail=box(.18,.18,Math.hypot(len,y1-y0)/m,M.vermilion,a,b+1.1,d);rail.rotation.order='YXZ';rail.rotation.set(-Math.atan2(y1-y0,len),dir,0)}}}
  // rocks along canal and ponds
  const spots=[];
  for(let i=1;i<P.length;i++){const [ax,az]=P[i-1],[bx,bz]=P[i],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l;
    for(let s=0;s<l;s+=1.3)for(const k of[-R,R])spots.push([ax+(bx-ax)*s/l+nx*k,az+(bz-az)*s/l+nz*k])}
  for(const [x,z,r] of L.ponds_xzr)for(let a=0;a<6.283;a+=1.3/r)spots.push([x+Math.cos(a)*r,z+Math.sin(a)*r]);
  const keep=spots.filter(([x,z])=>!wet(x,z,.6)&&!L.bridges.some(b=>onBridge(b,x,z,.5)));
  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),M.rock,keep.length),o=new THREE.Object3D();
  keep.forEach(([x,z],i)=>{o.position.set(x,-.35,z);o.rotation.set(hash(x,z)*3,hash(z,x)*6,0);o.scale.set(.6+hash(i,1)*.6,.5+hash(i,2)*.5,.6+hash(i,3)*.6);o.updateMatrix();rocks.setMatrixAt(i,o.matrix)});
  rocks.castShadow=rocks.receiveShadow=true;group.add(rocks);
  return {group,tiles,height};
}
