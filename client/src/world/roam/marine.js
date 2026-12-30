import {MathUtils} from 'three';
import {port,beaches,bounds,closest,dist} from './island.js';
import {startCircuit,checkpoint} from './circuit.js';
import {fleet} from './coastLife.js';
import {pierVessels} from './harborTrip.js';
const anchored=[...fleet,...pierVessels];
import {mooring} from './fishery.js';
import {seaHeight} from '../vangia/atmosphere.js';

const {damp,clamp}=MathUtils;
const shift=(o,d,l=0)=>({x:o.x+Math.sin(o.yaw)*d+Math.cos(o.yaw)*l,z:o.z+Math.cos(o.yaw)*d-Math.sin(o.yaw)*l});
const hull=(point,yaw,name)=>({...point,yaw,name,width:2.06,length:5.6,steer:0,bank:0,drift:0});
export function flotilla(){
  return [hull({x:port.x,z:port.z-15},2.315,'Vạn Gia'),
    ...beaches.map(s=>hull(shift(s,27,6),s.yaw+1.05,s.name))];
}
export function boatNearby(p){
  if(p.mode==='boat'||p.mode==='bike'||p.immersion>.7)return null;
  const b=closest(p,p.boats);
  return dist(p,b)<=4.6?b:null;
}
export function embark(p,b){
  Object.assign(p,{mode:'boat',craft:b,x:b.x,z:b.z,yaw:b.yaw,facing:b.yaw,
    speed:0,dive:false,immersion:0,auto:false,view:false,noticeUntil:0});
  b.bank=b.drift=b.steer=0;
  if(p.mark===undefined||p.lastVessel!==b)startCircuit(p);
  p.lastVessel=b;
}
export function disembark(p,land){
  if(p.mode!=='boat'||Math.abs(p.speed)>1.2)return false;
  const b=p.craft;
  const exits=[shift(b,0,1.85),shift(b,0,-1.85),shift(b,-3.64)];
  const exit=exits.find(v=>v.x>bounds[0]&&v.x<bounds[2]&&v.z>bounds[1]&&v.z<bounds[3]&&
    land.height(v.x,v.z)<p.clock.tide-.28&&!p.boats.some(o=>o!==b&&dist(v,o)<3.3));
  if(!exit)return false;
  const yaw=Math.atan2(b.x-exit.x,b.z-exit.z)+.77;
  const swim=land.height(exit.x,exit.z)<p.clock.tide-1.16;
  Object.assign(p,exit,{mode:swim?'swim':'foot',yaw,facing:yaw,craft:null,view:false,
    speed:0,suit:true,noticeUntil:0});
  b.bank=b.drift=b.steer=0;
  return true;
}
// Mũi, đuôi và mạn cùng lấy mẫu. Giữ đủ độ sâu cả khi nước rút hết.
export function clearance(b,land,boats,own){
  let free=Infinity;
  for(const d of [-2.64,-1.35,0,1.35,2.64]){
    const r=d>2?.41:1.04;
    for(const l of [-r,0,r]){
      const {x,z}=shift(b,d,l);
      if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3])return -10;
      free=Math.min(free,-land.height(x,z)-1.16);
    }
    const a=shift(b,d);
    if(dist(a,mooring)<10){
      for(const j of [-3.6,-1.8,0,1.8,3.6])free=Math.min(free,dist(a,shift(mooring,j))-3.02);
    }
    for(const vessel of anchored){
      const long=vessel.length>15;
      if(dist(a,vessel)>(long?15:9))continue;
      const compact=vessel.scale<1||vessel.post;
      const end=compact?(vessel.length-vessel.width)*.5:long?9:3;
      const radius=compact?1.33+vessel.width*.5:long?3.52:2.61;
      const steps=long?6:2;
      for(let k=-steps;k<=steps;k++)free=Math.min(free,dist(a,shift(vessel,k*end/steps))-radius);
    }
    for(const other of boats)if(other!==own&&dist(other,b)<7){
      for(const j of [-1.95,0,1.95])free=Math.min(free,dist(a,shift(other,j))-2.23);
    }
  }
  return free;
}
export function boatStep(p,land,gas,right,brake,dt,wet){
  const b=p.craft;
  b.steer=damp(b.steer,-right,5,dt);
  const limit=brake?0:gas>0?21-4*wet:gas<0?-5:0;
  const accel=brake?9:!gas?1.1+Math.abs(p.speed)*.21:gas*p.speed<0?6:4.4;
  p.speed+=clamp(limit-p.speed,-dt*accel,dt*accel);
  const spin=b.steer*(p.speed<-.1?-1:1)*(.52+Math.min(.49,Math.abs(p.speed)*.055));
  b.drift=damp(b.drift,-spin*p.speed*.17,3.1,dt);
  b.bank=damp(b.bank,spin*Math.min(.235,Math.abs(p.speed)*.016),4,dt);
  const yaw=b.yaw+spin*dt;
  const next={...shift({...b,yaw},p.speed*dt,b.drift*dt),yaw};
  if(clearance(next,land,p.boats,b)>0)Object.assign(b,next);
  else{
    if(Math.abs(p.speed)>1.4)p.impact={at:p.seconds,power:Math.min(1,Math.abs(p.speed)*.09)};
    p.speed*=-.13;
    b.drift=0;
    if(clearance({...b,yaw},land,p.boats,b)>0)b.yaw=yaw;
    p.notice='Vướng bờ hoặc vật cản · Lùi và đổi hướng';
    p.noticeUntil=p.seconds+1.25;
  }
  p.x=b.x;p.z=b.z;p.facing=p.yaw=b.yaw;
  checkpoint(p);
}
export function flotation(b,p){
  const wave=(d,l)=>{
    const q=shift(b,d,l);
    return seaHeight(q.x,q.z,p.seconds);
  };
  const fast=b===p.craft?Math.min(1,Math.abs(p.speed)/16):0;
  const fore=wave(1.86,0),aft=wave(-1.86,0),left=wave(0,-.83),right=wave(0,.83);
  return {y:p.clock.tide+(fore+aft+left+right)*.25+.07*fast,
    pitch:Math.atan2(aft-fore,3.72)-.047*fast,roll:b.bank+Math.atan2(right-left,1.66)};
}
export function disturb(p,depth){
  const craft=p.mode==='boat'||p.mode==='passenger';
  if(!craft&&(p.mode==='bike'||depth<.06||p.immersion>.53))return;
  const last=p.wakes.findLast(w=>!w.limb);
  const gap=last?p.seconds-last.time:10;
  const speed=Math.abs(p.speed);
  if((craft&&speed<.6)||gap<(craft?.125:.21)||(!craft&&speed<.2&&gap<.73))return;
  const q=p.mode==='passenger'?shift(p,p.passage?.kind==='ferry'?-6.86:-4.36):craft?shift(p,p.speed>=0?-2.68:2.54):p;
  p.wakes.push({x:q.x,z:q.z,time:p.seconds,strength:craft?.11+Math.min(1,speed/18):.038+.036*speed});
  if(p.wakes.length>24)p.wakes.shift();
}
