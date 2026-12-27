// Game-style frame pacing: a fixed frame cap, a frame budget, and quality levels that adapt to it.
const LEVELS=[
  {name:'Ultra', scale:1.6, lod:1.3, reflect:1, petals:1},
  {name:'High',  scale:1.35,lod:1,   reflect:2, petals:1},
  {name:'High-', scale:1.15,lod:.9,  reflect:2, petals:.8},
  {name:'Medium',scale:1,   lod:.75, reflect:3, petals:.65},
  {name:'Low',   scale:.85, lod:.6,  reflect:5, petals:.45}];
export function createPerf(apply,phone){
  let level=1,auto=true,next=0,last=0,count=0,missed=0,calm=0,patience=3;
  const set=l=>{level=l;apply(LEVELS[l])};set(1);
  const perf={target:phone?30:60,gap:0,
    get name(){return(auto?'Auto ':'')+LEVELS[level].name},
    cycle(){ // Auto, then each fixed level, then Auto again
      if(auto){auto=false;set(0)}else if(level<LEVELS.length-1)set(level+1);else{auto=true;set(1)}
      count=missed=calm=0},
    tick(now){
      const step=1000/perf.target;
      if(now<next-3)return 0; // frame cap: wait for the next slot
      next=Math.max(next+step,now);
      const gap=now-last;last=now;
      if(gap>500)return 1/perf.target; // first frame, or the tab was hidden
      perf.gap=gap;
      if(gap>step*1.3)missed++;
      if(auto&&++count>=perf.target*2){ // judge the last two seconds
        if(missed>count*.1&&level<LEVELS.length-1){set(level+1);patience=Math.min(patience*2,40);calm=0}
        else if(missed<count*.02&&level>0&&++calm>=patience){set(level-1);calm=0}
        count=missed=0}
      return Math.min(gap/1000,.1)}};
  return perf;
}
