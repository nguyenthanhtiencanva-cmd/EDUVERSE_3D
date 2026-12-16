import {MathUtils} from 'three';
import {dist} from './island.js';
const {lerp,smoothstep}=MathUtils;
const seated=m=>m==='bike'||m==='boat';
const snapshot=({mode,x,z,yaw,facing,craft,suit})=>({mode,x,z,yaw,facing,craft,suit});
export function changeVehicle(p,action){
  if(p.transfer||p.paused)return;
  const from=snapshot(p);
  action();
  if(p.mode===from.mode)return;
  const boat=from.mode==='boat'||p.mode==='boat';
  // Nút ra ca nô tại cảng đưa người chơi tới mạn tàu trước khi leo lên.
  if(boat&&dist(from,p)>4.61){
    Object.assign(from,{mode:'swim',x:p.x+1.92*Math.cos(p.yaw),z:p.z-1.92*Math.sin(p.yaw),
      yaw:p.yaw,facing:p.yaw-Math.PI/2,suit:true});
  }
  const to=snapshot(p);
  const approach=seated(to.mode)?Math.max(0,dist(from,to)-(boat?1.96:1.09))/2.42:0;
  p.transfer={from,to,boat,start:p.seconds,approach,duration:(boat?1.18:.82)+approach};
  p.view=false;
}
export function tickTransfer(p){
  const t=p.transfer;
  if(!t)return false;
  if(p.seconds-t.start<t.duration)return true;
  if(t.to.mode==='swim'){
    p.wakes.push({x:p.x,z:p.z,time:p.seconds,strength:.76});
    if(p.wakes.length>24)p.wakes.shift();
  }
  p.blend=+(p.mode==='swim');
  p.transfer=null;
  return false;
}
export function transferPose(p){
  const t=p.transfer;
  if(!t)return null;
  const {from:a,to:b,boat}=t;
  const elapsed=p.seconds-t.start;
  const f=smoothstep((elapsed-t.approach)/(t.duration-t.approach),0,1);
  const step=Math.min(elapsed,t.approach)*2.42/Math.max(.01,dist(a,b));
  const progress=step+(1-step)*f;
  const walking=t.approach>0&&a.mode==='foot'?1-smoothstep(elapsed,t.approach-.14,t.approach+.09):0;
  const rot=(x,y)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*f;
  const arc=Math.sin(Math.PI*f);
  const ride=seated(b.mode)?smoothstep(f,.29,.98):1-smoothstep(f,.02,.71);
  const afloat=a.mode==='swim'?1-smoothstep(f,0,.37):b.mode==='swim'?smoothstep(f,.63,1):0;
  const vehicle=seated(a.mode)?a:b,walker=vehicle===a?b:a;
  const side=Math.sign((walker.x-vehicle.x)*Math.cos(vehicle.yaw)-(walker.z-vehicle.z)*Math.sin(vehicle.yaw));
  return {x:lerp(a.x,b.x,progress),z:lerp(a.z,b.z,progress),yaw:rot(a.yaw,b.yaw),
    walking,facing:rot(walking?Math.atan2(b.x-a.x,b.z-a.z):a.facing,b.facing),
    vehicle,ride,afloat,side,arc,boat,lift:(boat?.94:.154)*arc,from:a,to:b,f};
}
