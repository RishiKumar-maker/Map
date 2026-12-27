// Sun and moon: real spheres (reusable and exportable) with soft halos, held infinitely far away.
import * as THREE from 'three';
const DIST=900;
export function direction({compass_deg,elevation_deg}){
  const a=compass_deg*Math.PI/180, e=elevation_deg*Math.PI/180;
  return new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
}
function canvas(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const radial=(g,x,y,r,stops)=>{const f=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([at,c])=>f.addColorStop(at,c));g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)};
const halo=(rgb,core)=>canvas(256,256,g=>radial(g,128,128,128,[[0,`rgba(${rgb},${core})`],[.18,`rgba(${rgb},${core*.55})`],[.5,`rgba(${rgb},${core*.14})`],[1,`rgba(${rgb},0)`]]));
const sunMap=()=>canvas(64,64,g=>{g.fillStyle='#fff3cc';g.fillRect(0,0,64,64)});
const moonMap=()=>canvas(512,256,g=>{
  let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
  g.fillStyle='#eef0f4';g.fillRect(0,0,512,256);
  for(let i=0;i<14;i++)radial(g,r()*512,50+r()*156,28+r()*45,[[0,'rgba(120,130,150,.45)'],[.6,'rgba(125,135,155,.25)'],[1,'rgba(125,135,155,0)']]); // seas
  for(let i=0;i<150;i++){const x=r()*512,y=r()*256,k=2+r()*r()*14; // craters
    radial(g,x,y,k,[[0,'rgba(140,145,160,.35)'],[.7,'rgba(150,155,170,.3)'],[.85,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']])}
});
function body(name,dir,radius,map,halos){
  const group=new THREE.Group();group.name=name;
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),new THREE.MeshBasicMaterial({name,map,fog:false})));
  for(const [size,rgb,core,additive] of halos){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:halo(rgb,core),fog:false,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
    s.scale.setScalar(size);group.add(s);
  }
  // follow whichever camera is drawing (the water mirror too), so it never gets closer
  for(const o of group.children){o.frustumCulled=false;o.renderOrder=-1;
    o.onBeforeRender=(r,scene,camera)=>{group.position.copy(camera.position).addScaledVector(dir,DIST);group.updateMatrixWorld(true)}}
  return group;
}
export function createSky(rules){
  const sun=body('sun',direction(rules.sun),22,sunMap(),[[130,'255,236,170',.95,false],[420,'255,170,90',.55,false]]);
  const moon=body('moon',direction(rules.moon),27,moonMap(),[[140,'190,208,255',.55,true],[360,'120,145,230',.3,true]]);
  const group=new THREE.Group();group.name='sky';const clouds=createClouds();group.add(sun,moon,clouds);
  return{group,sun,moon,clouds};
}
// one dome and one small noise texture: cheap, and hidden pixels are never shaded
function createClouds(){
  const n=256, hash=(x,y,p)=>{const s=Math.sin((x%p)*127.1+(y%p)*311.7)*43758.5453;return s-Math.floor(s)};
  const noise=(x,y,p)=>{const i=Math.floor(x),j=Math.floor(y),u=(x-i)**2*(3-2*(x-i)),v=(y-j)**2*(3-2*(y-j));
    return(hash(i,j,p)*(1-u)+hash(i+1,j,p)*u)*(1-v)+(hash(i,j+1,p)*(1-u)+hash(i+1,j+1,p)*u)*v};
  const map=canvas(n,n,g=>{const img=g.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.5,p=4;for(let o=0;o<5;o++){s+=a*noise(x/n*p,y/n*p,p);a*=.5;p*=2}
      img.data.set([s*255,s*255,s*255,255],(y*n+x)*4)}
    g.putImageData(img,0,0)});
  map.colorSpace=THREE.NoColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const material=new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,
    uniforms:{map:{value:map},time:{value:0},color:{value:new THREE.Color('#fff1ea')},opacity:{value:.92}},
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float time,opacity;uniform vec3 color;varying vec3 d;
    void main(){vec3 v=normalize(d);vec2 p=v.xz/(v.y+.18)*.22;
    float s=texture2D(map,p+vec2(time*.004,0.)).r*.72+texture2D(map,p*2.7+vec2(time*.009,time*.003)).r*.28;
    gl_FragColor=vec4(color*(.85+.3*smoothstep(.5,.8,s)),smoothstep(.5,.72,s)*smoothstep(.02,.2,v.y)*opacity);
    #include <colorspace_fragment>
    }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(870,32,12,0,Math.PI*2,0,Math.PI/2),material);
  dome.name='clouds';dome.frustumCulled=false;dome.renderOrder=-.5;
  dome.onBeforeRender=(r,scene,camera)=>{material.uniforms.time.value=performance.now()/1000;dome.position.copy(camera.position);dome.updateMatrixWorld()};
  return dome;
}
