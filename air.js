// Light in the air: sun shafts and drifting motes by day, moonbeams and fireflies by night.
import * as THREE from 'three';
import {direction} from './sky.js';
export function createAir(L,sun,moon,phone){
  const u={time:{value:0},dir:{value:direction(sun)},color:{value:new THREE.Color('#ffd9a0')},strength:{value:.11}};
  const make=(vertexShader,fragmentShader,uniforms=u)=>new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const n=phone?10:22, rays=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));rays.instanceCount=n;
  rays.setAttribute('base',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({length:n},()=>[Math.random()*90,6+Math.random()*12,Math.random()*90]).flat()),3));
  const shafts=new THREE.Mesh(rays,make(`attribute vec3 base;uniform vec3 dir;uniform float time;varying vec2 v;varying float k;
  void main(){v=uv;vec3 c=vec3(cameraPosition.x+mod(base.x-cameraPosition.x+45.,90.)-45.,base.y,cameraPosition.z+mod(base.z-cameraPosition.z+45.,90.)-45.);
  vec3 side=normalize(cross(dir,cameraPosition-c));vec3 p=c+dir*(uv.y-.5)*80.+side*(uv.x-.5)*(2.+fract(base.x)*6.);
  float d=distance(c.xz,cameraPosition.xz);k=smoothstep(45.,30.,d)*smoothstep(7.,18.,d)*(.6+.4*sin(time*.6+base.x));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `uniform vec3 color;uniform float strength;varying vec2 v;varying float k;void main(){float a=sin(v.x*3.1416);gl_FragColor=vec4(color,a*a*sin(v.y*3.1416)*k*strength);}`));
  const points=(list,vertexShader,uniforms)=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(list.flat(),3));
    const p=new THREE.Points(g,make(vertexShader,`uniform vec3 color;varying float k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(color,max(0.,1.-d*d)*k);}`,uniforms));p.frustumCulled=false;return p};
  const motes=points(Array.from({length:phone?700:1800},()=>[Math.random()*50,Math.random()*18,Math.random()*50]),
    `uniform float time;varying float k;void main(){vec3 q=position+vec3(sin(time*.3+position.y),time*.12,cos(time*.23+position.x));
    vec3 p=vec3(cameraPosition.x+mod(q.x-cameraPosition.x+25.,50.)-25.,mod(q.y,18.),cameraPosition.z+mod(q.z-cameraPosition.z+25.,50.)-25.);
    vec4 m=viewMatrix*vec4(p,1.);k=.35+.35*sin(time*2.+position.x*7.);gl_PointSize=clamp(70./-m.z,1.,5.);gl_Position=projectionMatrix*m;}`,u);
  const spots=[...L.ponds_xzr.map(([x,z,r])=>[x,z,r+4]),...L.canal.path.slice(1,-1).map(([x,z])=>[x,z,14])];
  const flies=points(Array.from({length:phone?250:600},(_,i)=>{const [x,z,r]=spots[i%spots.length];return[x+(Math.random()-.5)*r*2,.5+Math.random()*3,z+(Math.random()-.5)*r*2]}),
    `uniform float time;varying float k;void main(){vec3 p=position+vec3(sin(time*.7+position.z),sin(time*1.1+position.x)*.5,cos(time*.6+position.x));
    vec4 m=viewMatrix*vec4(p,1.);k=pow(.5+.5*sin(time*2.+position.x*3.+position.z),3.);gl_PointSize=clamp(160./-m.z,1.,10.);gl_Position=projectionMatrix*m;}`,
    {time:u.time,color:{value:new THREE.Color('#d8ff7a')}});
  flies.visible=false;
  const group=new THREE.Group().add(shafts,motes,flies);
  return{group,update:dt=>u.time.value+=dt,night(dark){u.dir.value.copy(direction(dark?{...moon,elevation_deg:38}:sun));u.color.value.set(dark?'#8fabff':'#ffd9a0');u.strength.value=dark?.09:.11;flies.visible=dark}};
}
