import { create } from 'zustand';
import { MathUtils, CatmullRomCurve3, Vector3 } from 'three';

import { roadHeading,ROAD_END } from './islandTerrain.js';
export { road,roadHeading,ROAD_END } from './islandTerrain.js';
export const CROSSING=3, VOYAGE=34;
const initial={explore:null,speed:0, distance:0, onboard:false, paused:false, walking:false,parking:false,carDistance:0,nearTraffic:false};
export const useRide=create(()=>initial);
export const controls=new Set();
export function clearRide(){
  controls.clear();
  useRide.setState(initial);
}

export function newDrive(){
  return {s:0,offset:1.48,speed:0,steer:0,angle:0,roll:0};
}
export function driveStep(car,keys,dt,wet=0){
  const {clamp,damp}=MathUtils;
  const forward=keys.has('KeyW'),back=keys.has('KeyS');
  const turn=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const brake=keys.has('Space') || (back && forward);
  const resistance=brake ? 7-2*wet : forward||back ? 0 : 1.15;
  const accel=brake ? 0 : forward ? (car.speed<0?6:3.25) : back ? (car.speed>0?-6:-2.4) : 0;
  car.speed=clamp(Math.sign(car.speed)*Math.max(0,Math.abs(car.speed)-resistance*dt)+accel*dt,-3.6,10.5-1.4*wet);
  car.steer=damp(car.steer,turn*.36,6,dt);
  // Trợ lái theo đường cong, giảm tốc khi hai bánh chạm lề.
  car.angle=damp(car.angle,car.steer*Math.sign(car.speed),Math.abs(car.speed)*.72,dt);
  const step=car.speed*dt;
  car.offset+=Math.sin(car.angle)*step;
  if(Math.abs(car.offset)>2.86){
    car.offset=clamp(car.offset,-2.86,2.86);
    car.speed*=Math.exp(-2*dt);
    car.angle=0;
  }
  car.s=clamp(car.s+Math.cos(car.angle)*step/Math.hypot(1,Math.tan(roadHeading(car.s))),0,ROAD_END);
  car.roll+=step/.296;
  if(car.s===0||car.s===ROAD_END)car.speed=0;
}

// Đường vòng tính từ tâm tàu. Khi cập bến, mũi tàu lại hướng Tây.
const bay=new CatmullRomCurve3([[0,0],[-6,-.8],[-13,-12],[-39,-54],[-47,-111],
  [-25,-151],[16,-139],[17,-89],[24,-39],[16,-7],[7,-1.35],[0,0]]
  .map(([x,z])=>new Vector3(x,0,z)));
export function voyageAt(seconds){
  const u=MathUtils.clamp((seconds-CROSSING)/(VOYAGE-CROSSING),0,1);
  const progress=u*u*(3-2*u);
  const p=bay.getPointAt(progress), t=bay.getTangentAt(progress);
  return {x:p.x,z:p.z,yaw:Math.atan2(t.z,-t.x)*MathUtils.smoothstep(u,0,.09)*(1-MathUtils.smoothstep(u,.91,1)),
    speed:bay.getLength()*6*u*(1-u)/(VOYAGE-CROSSING)};
}
