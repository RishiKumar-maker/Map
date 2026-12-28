export function createExplorer(camera,el,L,terrain){
  const pos=camera.position, keys={}, touches=new Map();
  let mode='walk',yaw=0,pitch=0,feet=0,goal=null,look=null;
  camera.rotation.order='YXZ';
  const spawn=()=>{const [x,z]=L.rules.spawn;feet=terrain.height(x,z);pos.set(x,feet+1.7,z);yaw=0;pitch=.08};
  const [hx,hz]=L.hero_weeping_sakura;
  const blocked=(x,z)=>Math.hypot(x-hx,z-hz)<1.5||L.sakura.some(([a,c])=>Math.abs(x-a)<.6&&Math.abs(z-c)<.6&&Math.hypot(a-hx,c-hz)>10)||(L.blockers||[]).some(([a,c,w,d])=>Math.abs(x-a)<w/2+.3&&Math.abs(z-c)<d/2+.3)||Math.abs(x)>198||Math.abs(z)>198||L.buildings.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2&&!((b.id==='GATE'||b.id==='SANMON')&&Math.abs(x-b.x)<3));
  const release=()=>{if(mode==='shot'){mode='fly';yaw=camera.rotation.y;pitch=camera.rotation.x}};
  addEventListener('keydown',e=>{keys[e.code]=true;if(/^(Key[WASDQE]|Arrow)/.test(e.code))release()});
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
  el.addEventListener('pointerdown',e=>{release();el.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,stick:e.pointerType==='touch'&&e.clientX<innerWidth/2})});
  el.addEventListener('pointermove',e=>{const t=touches.get(e.pointerId);if(!t)return;
    if(!t.stick){yaw-=(e.clientX-t.x)*.004;pitch=Math.max(-1.4,Math.min(1.4,pitch-(e.clientY-t.y)*.004))}
    t.x=e.clientX;t.y=e.clientY});
  for(const n of['pointerup','pointercancel'])el.addEventListener(n,e=>touches.delete(e.pointerId));
  spawn();
  return {
    takeOver(){mode='fly';yaw=camera.rotation.y;pitch=camera.rotation.x},
    setMode(m){release();mode=m;if(m==='walk'){feet=terrain.height(pos.x,pos.z);if(feet<-1||blocked(pos.x,pos.z))spawn();else pos.y=feet+1.7}},
    shot(s){look=look||pos.clone();look.set(0,0,-30).applyQuaternion(camera.quaternion).add(pos);mode='shot';goal=s},
    update(dt){const want=mode==='shot'?goal.fov||camera.userData.fov||60:camera.userData.fov||60;if(Math.abs(camera.fov-want)>.05){camera.fov+=(want-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}
      if(mode==='shot'){const k=1-Math.exp(-2*dt),[a,b,c]=goal.pos,[x,y,z]=goal.look;
        pos.lerp({x:a,y:b,z:c},k);look.lerp({x,y,z},k);camera.lookAt(look);return}
      const down=(...c)=>c.some(n=>keys[n])?1:0, clamp=v=>Math.max(-1,Math.min(1,v));
      let f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'), r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
      for(const t of touches.values())if(t.stick){r+=clamp((t.x-t.sx)/50);f-=clamp((t.y-t.sy)/50)}
      const v=(down('ShiftLeft','ShiftRight')?2.5:1)*(mode==='fly'?30:3.5)*dt;
      const flat=mode==='fly'?Math.cos(pitch):1;
      const dx=(-Math.sin(yaw)*f*flat+Math.cos(yaw)*r)*v, dz=(-Math.cos(yaw)*f*flat-Math.sin(yaw)*r)*v;
      if(mode==='fly'){pos.x+=dx;pos.z+=dz;pos.y+=(Math.sin(pitch)*f+down('KeyE')-down('KeyQ'))*v;pos.y=Math.max(pos.y,terrain.height(pos.x,pos.z)+1)}
      else{for(const [mx,mz] of[[dx,0],[0,dz]]){const x=pos.x+mx,z=pos.z+mz,h=terrain.height(x,z);
          if(!blocked(x,z)&&!terrain.solid?.(x,z)&&Math.abs(h-feet)<.8){pos.x=x;pos.z=z;feet=h}}
        pos.y=feet+1.7}
      camera.rotation.set(pitch,yaw,0);
    }
  };
}
