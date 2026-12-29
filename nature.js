// Procedural models: rocks, garden pines, bamboo, mountains and swimming koi.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),a=(x-i)**2*(3-2*(x-i)),b=(y-j)**2*(3-2*(y-j));
  return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b}
export function rock(seed,sx=1,sy=.65,sz=1){
  const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
    const k=1+.38*Math.sin(v.x*3+seed)*Math.sin(v.y*4+seed*2)*Math.sin(v.z*3.5+seed)+.16*Math.sin(v.x*7+v.z*9+seed);
    p.setXYZ(i,v.x*k*sx,v.y*k*sy,v.z*k*sz)}
  g.computeVertexNormals();return g;
}
export function pine(){
  const curve=new THREE.CatmullRomCurve3([V(),V(.7,3,.2),V(-.4,6,-.3),V(.5,9,.1),V(.2,11.5,0)]);
  const wood=new THREE.TubeGeometry(curve,14,.4,7);
  const pads=[[-2,5,0,2.6],[2.3,7,.8,2.4],[-1.8,8.8,-1,2.2],[1.4,10,-.4,1.9],[.2,11.8,0,1.8]].map(([x,y,z,r],n)=>{
    const g=new THREE.SphereGeometry(r,14,8),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const k=.8+.45*noise(p.getX(i)*2+n*9,p.getZ(i)*2+p.getY(i));p.setXYZ(i,p.getX(i)*k+x,p.getY(i)*k*.34+y,p.getZ(i)*k+z)}
    g.computeVertexNormals();return g});
  return{wood,leaves:mergeGeometries(pads)};
}
export function bamboo(){
  const stems=[],leaves=[];
  for(let s=0;s<6;s++){const x=Math.cos(s*2.4)*s*.3,z=Math.sin(s*2.4)*s*.3,h=8+hash(s,1)*4;
    for(let y=0;y<h;y+=1.4){stems.push(new THREE.CylinderGeometry(.11,.12,1.34,6).translate(x,y+.7,z),new THREE.CylinderGeometry(.15,.15,.07,6).translate(x,y+1.37,z))}
    for(let i=0;i<22;i++){const a=hash(s,i)*6.3,y=h*(.55+.45*hash(i,s));
      leaves.push(new THREE.ConeGeometry(.11,1.1,3).scale(1,1,.15).rotateZ(1.9).translate(.6,0,0).rotateY(a).translate(x,y,z))}}
  return{wood:mergeGeometries(stems),leaves:mergeGeometries(leaves)};
}
export function mountains(){
  const na=180,nr=14,pos=[],col=[],idx=[],c=new THREE.Color();
  for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const a=i/na*Math.PI*2,r=240+j/nr*290,x=Math.cos(a)*r,z=Math.sin(a)*r;
    let h=0,amp=1,f=.011;for(let o=0;o<4;o++){h+=amp*(1-Math.abs(noise(x*f+9,z*f+9)*2-1));amp*=.5;f*=2.1}
    h=Math.pow(h/1.875,2)*Math.sin(j/nr*Math.PI)*150-3;pos.push(x,h,z);
    c.set(h>78?'#dfe4ea':h>48?'#737b6e':'#48654a').offsetHSL(0,0,(hash(i,j)-.5)*.05);col.push(c.r,c.g,c.b);
    if(i<na&&j<nr){const k=j*(na+1)+i;idx.push(k,k+1,k+na+1,k+1,k+na+2,k+na+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:THREE.DoubleSide}));
}
export function koi(ponds,count=40){
  const body=new THREE.SphereGeometry(.3,14,10).scale(1,.8,3.2),p=body.attributes.position;
  for(let i=0;i<p.count;i++){const k=1-Math.max(0,-p.getZ(i))*.7;p.setX(i,p.getX(i)*k);p.setY(i,p.getY(i)*k)}
  const fin=(x,z,r,flat)=>new THREE.ConeGeometry(r,r*2.2,8).rotateX(Math.PI/2).scale(flat?1:.12,flat?.12:1,1).translate(x,0,z);
  const geo=mergeGeometries([body,fin(0,-1.25,.3,false),fin(.34,.2,.17,true),fin(-.34,.2,.17,true)]);
  const col=[],q=geo.attributes.position,c=new THREE.Color();
  for(let i=0;i<q.count;i++){c.set(noise(q.getX(i)*5+3,q.getZ(i)*2.4)>.5?'#e8591c':'#f7f1e6');col.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const time={value:0},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,emissive:'#1c0a04'});
  mat.onBeforeCompile=s=>{s.uniforms.time=time;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.x+=sin(time*7.+position.z*3.+instanceMatrix[3].x)*.16*smoothstep(.3,-1.4,position.z);')};
  const mesh=new THREE.InstancedMesh(geo,mat,count),o=new THREE.Object3D();mesh.frustumCulled=false;
  const fish=Array.from({length:count},(_,i)=>{const [cx,cz,r]=ponds[i%ponds.length];return{cx,cz,r:3+hash(i,2)*(r-5),a:hash(i,5)*6.3,v:(.8+hash(i,7))*(i%2?1:-1),k:.8+hash(i,9)*.6}});
  return{mesh,update(dt){time.value+=dt;fish.forEach((f,i)=>{f.a+=dt*f.v/f.r;o.position.set(f.cx+Math.cos(f.a)*f.r,-1.15,f.cz+Math.sin(f.a)*f.r);
    o.rotation.y=-f.a+(f.v<0?Math.PI:0);o.scale.setScalar(f.k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true}};
}
