import {MathUtils} from 'three';
import {shoreDistance} from '../coast2026.js';
import observations from '../../education/ben-hen-observations.json' with {type:'json'};

const {lerp,smoothstep,clamp}=MathUtils;
const widths=observations.relativeWidths;
// Chainage is illustrative. Image rows set the rhythm of wider/narrower sand,
// never the XY position of the beach. The metric reference is the island raster.
export function apron(u){
  const t=clamp((u+160)/250,0,1)*(widths.length-1);
  const i=Math.min(widths.length-2,Math.floor(t));
  const observed=12.6*lerp(widths[i],widths[i+1],smoothstep(t-i,0,1));
  // A continuous sandy landing at the boat haul-out, leaving the access path open.
  return lerp(Math.max(14.5,observed),observed,smoothstep(Math.abs(u-16),10,31));
}
export function henRelief(site,metres){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  const start=-174,last=96;
  const distance=(u,v)=>shoreDistance((site.x+c*u+s*v)*metres,(site.z-s*u+c*v)*metres)/metres;
  const samples=[];
  // Find the seaward crossing locally. Do not reconnect the tidal inlet west of the sand spit.
  for(let i=start;i<=last;i++){
    let v=43;
    while(v> -9&&distance(i,v)<0)v--;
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
  function shore(u){
    const t=clamp(u,start,last)-start,i=Math.min(smooth.length-2,Math.floor(t));
    return lerp(smooth[i],smooth[i+1],t-i);
  }
  function level(u,v,d,base){
    if(u<=start||u>=last||v< -55||v>63)return base;
    const x=shore(u)-v;
    const blend=smoothstep(u,start,-151)*(1-smoothstep(u,82,last))*
      (1-smoothstep(Math.abs(x),20,37))*(1-smoothstep(Math.abs(x-d),1.6,6));
    if(blend<=0)return base;
    const width=apron(u);
    // A flatter swash zone, steeper upper beach, low dune and a sheltered hollow.
    const t=Math.max(0,x/width);
    const crest=2.02+.17*Math.sin(u*.081);
    const bank=crest*Math.min(1,t*(.72+.28*smoothstep(t,.08,.83)));
    const ridge=(.46+.14*Math.sin(u*.24))*Math.exp(-(((x-width-2.7)/3.8)**2));
    const hollow=.28*Math.exp(-(((x-width-8)/4.2)**2));
    const noise=.097*Math.sin(.46*u+.31*x)*Math.sin(.85*x+.17*u)*smoothstep(t,.5,1.32);
    const sand=bank+ridge-hollow+noise;
    const bottom=.32*x+.14*Math.sin(.92*x+.11*u)*smoothstep(-x,1,4);
    const y=x>=0?sand:Math.max(-6,bottom);
    return lerp(base,y,blend);
  }
  return {level,shore};
}
