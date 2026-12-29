// Water with real reflection and refraction, redrawn every 3rd frame while ripples stay smooth.
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {Refractor} from 'three/addons/objects/Refractor.js';
import {ripples} from './water.js';
export function createSurface(res){
  const geo=new THREE.PlaneGeometry(400,400), place=o=>{o.rotation.x=-Math.PI/2;o.position.y=-.7;o.updateMatrixWorld();return o};
  const opts={textureWidth:res,textureHeight:res,clipBias:.003}, mirror=place(new Reflector(geo,opts)), through=place(new Refractor(geo,opts));
  const material=new THREE.ShaderMaterial({uniforms:{tReflect:{value:mirror.getRenderTarget().texture},tRefract:{value:through.getRenderTarget().texture},
    mReflect:{value:mirror.material.uniforms.textureMatrix.value},mRefract:{value:through.material.uniforms.textureMatrix.value},
    ripple:{value:ripples()},time:{value:0},sunColor:{value:new THREE.Color('#ffd3a0')},sunDirection:{value:new THREE.Vector3(-.91,.34,.24)}},
  vertexShader:`uniform mat4 mReflect,mRefract;varying vec4 a,b;varying vec3 w;
  void main(){a=mReflect*vec4(position,1.);b=mRefract*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D tReflect,tRefract,ripple;uniform float time;uniform vec3 sunColor,sunDirection;varying vec4 a,b;varying vec3 w;
  void main(){vec2 p=w.xz/14.;vec3 n=texture2D(ripple,p+vec2(time*.03,time*.012)).xyz+texture2D(ripple,p*1.9-vec2(time*.02,time*.035)).xyz-1.;
  vec3 N=normalize(vec3(n.x*.35,1.,n.y*.35)),V=normalize(cameraPosition-w);vec2 d=N.xz*.035;
  vec3 deep=texture2D(tRefract,b.xy/b.w+d).rgb*vec3(.6,.86,.84), sky=texture2D(tReflect,a.xy/a.w+d).rgb;
  float f=.04+.96*pow(1.-max(dot(V,N),0.),4.);
  gl_FragColor=vec4(mix(deep,sky,clamp(f+.1,0.,1.))+sunColor*pow(max(dot(reflect(-sunDirection,N),V),0.),160.)*2.,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
  const mesh=place(new THREE.Mesh(geo,material));let frame=0;
  mesh.onBeforeRender=(r,scene,camera)=>{if(frame++%3)return;mesh.visible=false;mirror.onBeforeRender(r,scene,camera);through.onBeforeRender(r,scene,camera);mesh.visible=true};
  return{mesh,group:{children:[mesh]},update:dt=>material.uniforms.time.value+=dt};
}
