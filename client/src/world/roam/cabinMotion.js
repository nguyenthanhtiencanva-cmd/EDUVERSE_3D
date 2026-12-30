import {MathUtils,Vector3,Euler} from 'three';
import {port} from './island.js';

const {clamp,lerp,smoothstep}=MathUtils;
export const staircase={count:11,low:.94,high:3.253,start:5.95,end:3.25};
const {count,low,high,start,end}=staircase;

// Coordinates relative to the hull. Positive Z always points towards the bow.
export function threshold(site,kind,boarding){
  const sign=boarding?1:-1;
  if(kind==='ferry')return [0,low+.024,-6.19*sign];
  if(site===port)return [.6*sign,.97,-3.09*sign];
  return [1.31*sign,.88,boarding?-1.08:.71];
}
const place={cano:[.564,.287,-2.16],ferry:[-.61,high,-1.82]};
function stops(site,kind,boarding){
  const door=threshold(site,kind,boarding);
  const s=boarding?-1:1;
  if(kind==='ferry')return [door,[0,low,s*start],[0,high,s*end],[-.61,high,s*2.57],place.ferry];
  const side=site!==port;
  const aisle=side?door[2]:s*2.56;
  return [door,...(side?[[door[0]*.64,.68,aisle]]:[[0,.72,aisle]]),
    [0,.47,aisle],[0,.47,-1.61],[.55,.47,-1.63],place.cano];
}
// Time the stair treads to the walk cycle. Stagger standing up and backing into the seat.
export function cabinRoute(site,kind,boarding){
  const ferry=kind==='ferry';
  const nodes=stops(site,kind,boarding);
  if(!boarding)nodes.reverse();
  const legs=[];
  let total=0;
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],b=nodes[i];
    const seat=!ferry&&(a===place.cano||b===place.cano);
    const stairs=ferry&&Math.abs(a[1]-b[1])>2;
    const d=Math.hypot(...a.map((n,j)=>b[j]-n));
    const duration=seat?1.18:stairs?count*.31:Math.max(.24,d/(ferry?1.62:1.21));
    const heading=seat?0:Math.atan2(b[0]-a[0],b[2]-a[2]);
    legs.push({a,b,seat,stairs,heading,duration,start:total,pace:d/duration});
    total+=duration;
  }
  return {legs,total,boarding,site,kind};
}
function turn(a,b,f){
  return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
}
export function cabinPose(route,time){
  const {legs,total,boarding}=route;
  const t=clamp(time,0,total);
  const i=legs.findIndex((l,j)=>j===legs.length-1||t<l.start+l.duration);
  const {a,b,stairs,heading,seat,start,duration,pace}=legs[i];
  const f=clamp((t-start)/duration,0,1);
  const next=legs[i+1]?.heading??(boarding?0:heading);
  const before=legs[i-1]?.heading??(boarding?heading:0);
  let yaw=turn(before,heading,.5+.5*smoothstep(f,0,.4));
  yaw=turn(yaw,next,.5*smoothstep(f,.6,1));
  // The last / first frame at sea is always facing forward.
  if(boarding&&i===legs.length-1)yaw=turn(yaw,0,smoothstep(f,.42,1));
  if(!boarding&&i===0)yaw=turn(0,yaw,smoothstep(f,0,.27));
  const sit=seat?smoothstep(boarding?f:1-f,.19,.96):0;
  const feet=new Vector3().fromArray(a).lerp(new Vector3().fromArray(b),seat?smoothstep(f,0,1):f);
  if(stairs){
    const step=f*count;
    feet.y=lerp(a[1],b[1],(Math.floor(step)+smoothstep(step%1,.09,.89))/count);
  }
  return {feet,yaw,sit,stairs,pace:seat?0:pace,step:f*count};
}
export function aboardPose(trip,hull,p){
  const {inside,kind}=trip;
  const pose=inside?cabinPose(inside.route,inside.time):
    {feet:new Vector3().fromArray(place[kind]),yaw:0,sit:kind==='cano'?1:0,pace:0};
  pose.feet.applyEuler(new Euler(hull.pitch,p.yaw,hull.roll,'YXZ'));
  pose.feet.add(new Vector3(p.x,hull.y,p.z));
  return pose;
}
