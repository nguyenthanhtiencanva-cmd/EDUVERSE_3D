import {stepPassage} from './harborTrip.js';
import {MathUtils} from 'three';
import {beaches,bounds,closest,destinations,dist,port,route} from './island.js';
import {stepLife} from './islandLife.js';
import {tickTransfer} from './transfer.js';
import {localContacts,overlap} from './contact.js';
import {boatStep,disturb,embark,flotilla} from './marine.js';
const {clamp,damp}=MathUtils;
export const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const offset=(a,yaw,d)=>({x:a.x+Math.sin(yaw)*d,z:a.z+Math.cos(yaw)*d});
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function cycle(h){
  // Ngày và triều đều là đồng hồ mô phỏng, độc lập với giờ trên thiết bị.
  const hour=(h%24+24)%24,phase=Math.PI*2*(hour-6)/24;
  const sun=Math.sin(phase),wave=Math.PI*2*(h-8)/12;
  const day=MathUtils.smoothstep(sun,-.23,.17);
  const dusk=1-MathUtils.smoothstep(Math.abs(sun),.035,.34);
  return {hour,phase,day,dusk,tide:.62*Math.sin(wave),rising:Math.cos(wave)>0};
}
export function createJourney(start,hour=8){
  const site=destinations.find(s=>s.id===start)||port;
  const walk=site.kind==='beach';
  const target=walk?port:beaches[1];
  const line=route(site.stop,target);
  const yaw=walk?site.yaw:bearing(site.stop,line.find(n=>dist(n,site.stop)>6)||target);
  const bike={x:site.stop.x,z:site.stop.z,yaw,roll:0,lean:0,steer:0};
  const p={bike,boats:flotilla(),craft:null,traffic:[],wakes:[],suit:walk,mode:walk?'foot':'bike',...(walk?offset(site,yaw,-4):{x:bike.x,z:bike.z}),
    yaw,facing:yaw,pitch:.12,speed:0,immersion:0,dive:false,hour,seconds:0,clock:cycle(hour),
    target,line,auto:false,view:false,paused:start==='ban-do',fast:false,notice:'',noticeUntil:0};
  if(start==='ca-no')embark(p,p.boats[0]);
  return p;
}
export function notify(p,text){
  p.notice=text;p.noticeUntil=p.seconds+3;
}
export function navigate(p,target){
  p.target=target;
  p.line=route(p.bike,target);
  if(p.mode==='bike'&&p.line.length&&dist(p,p.line[0])>6){
    p.auto=false;notify(p,'Hãy quay về đường chính hoặc đường nhánh để dẫn đường');return;
  }
  p.auto=p.mode==='bike'&&p.line.length>0;
  if(!p.auto)notify(p,'Quay lại xe để dùng dẫn đường');
}
export function toggleBike(p,land){
  if(p.mode==='boat')return;
  if(p.mode==='bike'){
    if(Math.abs(p.speed)>2){notify(p,'Phanh để xuống xe');return;}
    const exit=[1,-1].map(d=>offset(p,p.yaw+Math.PI/2,d*1.06)).find(q=>
      ![...(land.nearby?.(q)||[]),...p.traffic].some(o=>overlap(q.x,q.z,.32,o)));
    if(!exit){notify(p,'Dịch xe ra chỗ trống để xuống');return;}
    p.mode='foot';p.speed=0;p.auto=false;
    const site=closest(p,beaches);
    Object.assign(p,exit);
    if(dist(p,p.target.stop)<3&&dist(p,p.target)>2)p.yaw=bearing(p,p.target);
    else if(dist(p,site)<26)p.yaw=bearing(p,site);
  }else{
    if(dist(p,p.bike)>3.3){notify(p,'Đi về biểu tượng xe trên bản đồ');return;}
    if(land.height(p.bike.x,p.bike.z)<p.clock.tide-.25){notify(p,'Chờ thủy triều rút');return;}
    p.mode='bike';p.suit=false;p.dive=false;p.immersion=0;p.yaw=p.bike.yaw;
    p.x=p.bike.x;p.z=p.bike.z;p.speed=0;
  }
  p.facing=p.yaw;p.view=false;p.noticeUntil=0;
}
function advanceRoute(p,dt,wet){
  const [next,after]=p.line;
  const bend=next&&after&&dist(p,next)<7?Math.abs(turn(bearing(p,next),bearing(next,after))):0;
  const limit=next?.kind==='lane'?8:15;
  let travel=(p.speed=damp(p.speed,limit*(1-.26*wet)/(1+.48*bend),2.1,dt))*dt;
  while(travel>0 && p.line.length){
    const n=p.line[0],d=dist(p,n);
    if(d>.001){
      const a=bearing(p,n);
      p.yaw+=turn(p.yaw,a)*(1-Math.exp(-10*dt));
      Object.assign(p,offset(p,a,Math.min(d,travel)));
      travel-=d;
    }
    if(d<.001||dist(p,n)<.001)p.line.shift();
    else break;
  }
  if(!p.line.length){
    p.auto=false;p.speed=0;
    notify(p,dist(p,p.target)>5?'Điểm dừng · F xuống xe, đi bộ tới '+p.target.name:'Đã đến '+p.target.name+' · F xuống xe');
  }
}
export function advance(p,land,keys,dt,wet=0){
  if(p.paused||p.chat)return;
  p.seconds+=dt;
  p.hour+=dt*(p.fast?1:.05);
  p.clock=cycle(p.hour);
  if(p.passage){
    stepPassage(p,dt);
    if(p.mode==='passenger')disturb(p,10);
    return;
  }
  if(p.boarding||tickTransfer(p)||stepLife(p,dt,land,keys))return;
  const gas=+keys.has('KeyW')-keys.has('KeyS'),right=+keys.has('KeyD')-keys.has('KeyA');
  const brake=keys.has('Space');
  const {bike}=p;
  const prev={x:p.x,z:p.z};
  if(p.mode==='boat'){
    boatStep(p,land,gas,right,brake,dt,wet);
    disturb(p,10);
    return;
  }
  if(p.mode==='bike'){
    if(brake||gas||right)p.auto=false;
    const angle=p.yaw;
    if(p.auto)advanceRoute(p,dt,wet);
    else{
      const grip=land.road(p.x,p.z)<3.8?1:.44;
      const top=(18-4*wet)*grip;
      const limit=brake?0:gas>0?top:gas<0?-3:0;
      const accel=brake?13:gas===0?2.6:gas*p.speed<0?9:5;
      p.speed+=clamp(limit-p.speed,-accel*dt,accel*dt);
      bike.steer=damp(bike.steer,-right,10,dt);
      p.yaw+=bike.steer*Math.sign(p.speed)*Math.min(1.7,Math.abs(p.speed)*.45)*dt;
      Object.assign(p,offset(p,p.yaw,p.speed*dt));
    }
    const y=land.height(p.x,p.z),old=land.height(prev.x,prev.z);
    if(y<Math.min(.74,old)||Math.abs(y-old)>dist(p,prev)*.95+.035){
      Object.assign(p,prev);
      p.speed=0;p.auto=false;notify(p,'Dừng xe · F đi bộ');
    }
    localContacts(p,land);
    bike.lean=damp(bike.lean,clamp((p.yaw-angle)*p.speed/(dt||1)*.028,-.45,.45),5,dt);
    bike.roll+=dist(p,prev)*Math.sign(p.speed)/.306;
    p.facing=p.yaw;
  }else{
    p.yaw+=(+keys.has('KeyQ')-keys.has('KeyE'))*dt*1.88;
    const a=p.yaw+Math.atan2(-right,gas);
    const moving=gas||right;
    const swim=p.mode==='swim',fast=keys.has('ShiftLeft')||keys.has('ShiftRight');
    p.speed=damp(p.speed,moving?(swim?(fast?3.3:1.86):(fast?5.4:2.52)):0,8,dt);
    if(moving)p.facing+=turn(p.facing,a)*(1-Math.exp(-10*dt));
    Object.assign(p,offset(p,moving?a:p.facing,p.speed*dt));
    localContacts(p,land);
    const depth=p.clock.tide-land.height(p.x,p.z);
    p.mode=depth>(swim?.85:1.16)?'swim':'foot';
    if(depth>.24)p.suit=true;
    disturb(p,depth);
    if(brake||p.mode!=='swim')p.dive=false;
    p.immersion=clamp(damp(p.immersion,p.dive?3.7:0,2,dt),0,Math.max(0,depth-.72));
  }
  p.x=clamp(p.x,bounds[0],bounds[2]);p.z=clamp(p.z,bounds[1],bounds[3]);
  if(p.mode==='bike')Object.assign(bike,{x:p.x,z:p.z,yaw:p.yaw});
}

