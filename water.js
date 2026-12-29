import * as THREE from 'three';
import {Water} from 'three/addons/objects/Water.js';
import {M} from './materials.js';
function canvasTexture(size,paint){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);return new THREE.CanvasTexture(c)}
export function ripples(){const t=canvasTexture(256,(g,n)=>{const img=g.createImageData(n,n),waves=[[3,1],[-2,5],[7,-4],[5,8],[-11,3]];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=0,dy=0;for(const [a,b] of waves){const c=Math.cos((a*x+b*y)*2*Math.PI/n)/Math.hypot(a,b)*.35;dx+=c*a;dy+=c*b}
    const l=Math.hypot(dx,dy,2);img.data.set([128-dx/l*127,128-dy/l*127,128+2/l*127,255],(y*n+x)*4)}
  g.putImageData(img,0,0)});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const fallShader={transparent:true,depthWrite:false,side:THREE.DoubleSide,
vertexShader:`uniform float time;varying vec2 v;void main(){v=uv;vec3 p=position;p.z+=sin(uv.y*9.+time*3.)*.2+(1.-uv.y)*(1.-uv.y)*3.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
fragmentShader:`uniform float time;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){float s=n(vec2(v.x*24.,v.y*5.+time*4.))*.6+n(vec2(v.x*55.,v.y*13.+time*7.))*.4;
gl_FragColor=vec4(mix(vec3(.45,.68,.75),vec3(1.),s),(.3+s*.7)*smoothstep(0.,.2,v.x)*smoothstep(1.,.8,v.x));
#include <colorspace_fragment>
}`};
export function createWater(L,res){
  const group=new THREE.Group(), a=L.rules.sun.compass_deg*Math.PI/180, e=L.rules.sun.elevation_deg*Math.PI/180;
  // canal and ponds share one level, so one reflection pass serves them all
  const water=new Water(new THREE.PlaneGeometry(400,400),{textureWidth:res,textureHeight:res,waterNormals:ripples(),
    sunDirection:new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)),sunColor:0xffd3a0,waterColor:0x145a63,distortionScale:1.2,fog:true});
  water.rotation.x=-Math.PI/2;water.position.y=-.7;water.material.uniforms.size.value=5;
  const [wx,wz]=L.waterfall;
  // cliff behind the fall
  const rock=new THREE.BoxGeometry(14,28,28,7,14,14), p=rock.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(x,y,z)=>Math.sin(x*1.7+y*.9)+Math.sin(y*1.3+z*.7)+Math.sin(z*1.9+x);
    p.setXYZ(i,x+k(x,y,z)*.6,y+k(y,z,x)*.4,z+k(z,x,y)*.8)}
  rock.computeVertexNormals();
  const cliff=new THREE.Mesh(rock,M.rock);cliff.position.set(wx+11,12,wz);cliff.castShadow=cliff.receiveShadow=true;
  const fall=new THREE.ShaderMaterial({...fallShader,uniforms:{time:{value:0}}});
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(8,26,8,32),fall);sheet.position.set(wx+2,12,wz);sheet.rotation.y=-Math.PI/2;
  // mist
  const N=160, mp=new Float32Array(N*3), mist=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(mp,3));
  const soft=canvasTexture(64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const spray=new THREE.Points(mist,new THREE.PointsMaterial({map:soft,size:4,transparent:true,opacity:.22,depthWrite:false}));spray.frustumCulled=false;
  // petals drifting down the canal
  const path=L.canal.path, segs=path.slice(1).map((q,i)=>{const [x,z]=path[i],dx=q[0]-x,dz=q[1]-z;return{x,z,dx,dz,l:Math.hypot(dx,dz)}});
  const total=segs.reduce((s,q)=>s+q.l,0), P=700;
  const petals=new THREE.InstancedMesh(new THREE.CircleGeometry(.16,5).rotateX(-Math.PI/2).scale(1,1,.65),M.sakura,P);petals.frustumCulled=false;
  const seed=Array.from({length:P},()=>[Math.random()*total,(Math.random()-.5)*(L.canal.width-2),.5+Math.random()*.6,Math.random()*6]);
  const o=new THREE.Object3D();let time=0;
  function update(dt){
    time+=dt;water.material.uniforms.time.value+=dt*.5;fall.uniforms.time.value=time;
    seed.forEach((s,i)=>{let d=s[0]=(s[0]+s[2]*dt)%total,q=segs[0];for(q of segs){if(d<=q.l)break;d-=q.l}
      const t=d/q.l,side=s[1]+Math.sin(time*.4+s[3])*.4;
      o.position.set(q.x+q.dx*t-q.dz/q.l*side,-.64,q.z+q.dz*t+q.dx/q.l*side);o.rotation.y=s[3]+time*.2;o.updateMatrix();petals.setMatrixAt(i,o.matrix)});
    petals.instanceMatrix.needsUpdate=true;
    for(let i=0;i<N;i++){const k=(time*.25+i/N)%1,r=1+k*6,g=i*2.4;mp[i*3]=wx-1+Math.cos(g)*r*.6;mp[i*3+1]=-.5+k*5;mp[i*3+2]=wz+Math.sin(g)*r}
    mist.attributes.position.needsUpdate=true;
  }
  spray.userData.noReflect=petals.userData.noReflect=true;
  group.add(water,cliff,sheet,spray,petals);
  return {group,update};
}
