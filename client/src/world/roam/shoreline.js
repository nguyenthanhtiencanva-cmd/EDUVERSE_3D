import {MathUtils} from 'three';
import {shoreDistance} from '../coast2026.js';

const {lerp,clamp}=MathUtils;
export function shoreline(site,metres,start,last,inner,outer){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  const distance=(u,v)=>shoreDistance((site.x+c*u+s*v)*metres,(site.z-s*u+c*v)*metres)/metres;
  const samples=[];
  // Find the seaward crossing locally. Do not reconnect the tidal inlet west of the sand spit.
  for(let i=start;i<=last;i++){
    let v=outer;
    while(v>inner&&distance(i,v)<0)v--;
    let a=v,b=v+1;
    for(let k=0;k<9;k++){
      const m=(a+b)/2;
      if(distance(i,m)>0)a=m;else b=m;
    }
    samples.push((a+b)*.5);
  }
  const smooth=samples.map((v,i)=>{
    let sum=0;
    for(let k=-4;k<=4;k++)sum+=samples[clamp(i+k,0,samples.length-1)]*(5-Math.abs(k));
    return clamp(sum/25,v-.68,v+.68);
  });
  return function shore(u){
    const t=clamp(u,start,last)-start,i=Math.min(smooth.length-2,Math.floor(t));
    return lerp(smooth[i],smooth[i+1],t-i);
  };
}
