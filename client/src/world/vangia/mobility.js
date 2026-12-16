import { MathUtils } from 'three';
import { ROAD_END, roadZ, shoreAt, OBSTACLES, parkingAt } from './islandTerrain.js';

const {clamp,damp,smoothstep,lerp}=MathUtils;
const FRONT=6.2;
export function fleet(){
  return Array.from({length:12},(_,i)=>{
    const dir=i%2===0 ? -1 : 1;
    const pace=dir===1?8.45:7.35;
    return {s:(i>>1)*137+(dir<0?54:90),dir,pace,speed:pace,brake:false,roll:0};
  });
}
// Hai luồng xe độc lập. Giữ cự ly theo hướng chuyển động, kể cả lúc khách dừng sát lề.
export function advanceFleet(cars,player,dt,wet){
  for(const v of cars){
    let gap=Infinity;
    for(const other of cars){
      const ahead=(other.s-v.s)*v.dir;
      if(v.dir===other.dir && ahead>0)gap=Math.min(gap,ahead);
    }
    const d=(player.s-v.s)*v.dir;
    if(d>0 && Math.abs(player.offset-v.dir*1.77)<1.97)gap=Math.min(gap,d);
    const target=Math.min(v.pace*(1-.21*wet),Math.max(0,(gap-FRONT)*.95));
    v.brake=v.speed>target+.4 || target<.25;
    v.speed=clamp(target,v.speed-dt*5.5,v.speed+dt*2.1);
    const change=Math.min(v.speed*dt,Math.max(0,gap-FRONT));
    v.s+=v.dir*change;
    v.roll+=change/.315;
    if(v.s>ROAD_END+72)v.s=-70;
    if(v.s< -72)v.s=ROAD_END+70;
  }
}
export function assistTraffic(car,vehicles,dt){
  let warning=false;
  for(const v of vehicles){
    const d=v.s-car.s;
    if(v.dir<0 && d>=-9 && d<38){
      // Đưa xe về làn phải trước khi gặp xe ngược chiều.
      if(car.offset<.72){
        car.offset=damp(car.offset,1.45,4.4,dt);
        car.angle=Math.max(0,car.angle);
        warning=true;
      }
    }
    if(Math.abs(v.dir*1.77-car.offset)>=1.95)continue;
    if(d>0 && d<22 && car.speed>0){
      const limit=Math.max(0,(d-FRONT)*1.05+v.dir*v.speed);
      if(car.speed>limit){car.speed=limit;warning=true;}
    }
    if(d<0 && d> -11 && car.speed<0){
      car.speed=Math.max(car.speed,Math.min(0,d+FRONT));
      warning=true;
    }
  }
  return warning;
}

export function beginParking(car){
  const site=parkingAt(car.s);
  if(!site)return null;
  const to=car.s+Math.sign(car.speed||1)*clamp(Math.abs(car.speed)*.82,5,8);
  return {site,from:car.s,offset:car.offset,to,seconds:0};
}
export function mergeClear(s,cars){
  return !cars.some(v=>v.dir===1 && v.s>s-19 && v.s<s+13);
}
export function parkStep(car,park,dt,returning){
  park.seconds+=dt;
  const u=smoothstep(park.seconds,0,1.35);
  const progress=returning?1-u:u;
  const old=car.s;
  car.s=returning?park.to+6.5*u:lerp(park.from,park.to,u);
  car.offset=lerp(returning?1.56:park.offset,5.16,progress);
  car.angle=(returning?-.48:.46*Math.sign(park.to-park.from))*Math.sin(Math.PI*u);
  car.steer=car.angle;
  car.roll+=(car.s-old)/.296;
  car.speed=dt>0?(car.s-old)/dt:0;
  if(u===1)car.speed=0;
  return u===1;
}
export function newWalker(s){
  return {s,w:9.8,yaw:0,pitch:.12,facing:0,speed:0};
}
function allowed(s,w,site){
  if(Math.abs(s-site.station)>66 || w<6.55 || w>shoreAt(s)-2.75)return false;
  for(const o of OBSTACLES){
    if(Math.abs(s-o.s)<1 && Math.hypot(s-o.s,w-o.w)<o.r)return false;
  }
  return true;
}
export function walkStep(visitor,site,keys,dt,wet){
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const turn=Number(keys.has('KeyQ'))-Number(keys.has('KeyE'));
  visitor.yaw+=turn*dt*1.83;
  const length=Math.hypot(forward,right);
  const heading=visitor.yaw+Math.atan2(-right,forward);
  const running=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const distance=length?(running?4.3:2.12)*(1-.16*wet)*dt:0;
  const ds=distance*Math.sin(heading),dz=distance*Math.cos(heading);
  const {s,w}=visitor;
  const next=s+ds;
  const lateral=w+roadZ(s)-roadZ(next);
  if(allowed(next,lateral,site)){visitor.s=next;visitor.w=lateral;}
  if(allowed(visitor.s,visitor.w+dz,site))visitor.w+=dz;
  const dx=visitor.s-s;
  const movedZ=visitor.w-w+roadZ(visitor.s)-roadZ(s);
  const speed=dt>0?Math.hypot(dx,movedZ)/dt:0;
  visitor.speed=damp(visitor.speed,speed,14,dt);
  if(speed>.05){
    const angle=Math.atan2(dx,movedZ)-visitor.facing;
    visitor.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-14*dt));
  }
}
