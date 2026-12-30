import {CatmullRomCurve3,MathUtils,Vector3} from 'three';
import {ramp,mooringPosts} from './vanGia.js';
import {port,dist} from './island.js';
import {berth,muiNgoc,harborDeck} from './harbors.js';

export const terminals=[port,muiNgoc];
export const otherPort=site=>site===port?muiNgoc:port;
export const entrance=site=>site===port?berth(site,2.81,.64):berth(site,.78,-7.52);
export const landing=site=>site===port?berth(site,3.27,9.57):berth(site,-.44,7.79);
export const serviceDock=site=>site===port?berth(site,6.19,12.78):berth(site,-1.55,10.98);
const south=serviceDock(port),north=serviceDock(muiNgoc);
// Simulation route only. Pass west of the shoal north of Vạn Gia and ease alongside each pier.
const course=new CatmullRomCurve3([
  south,{x:south.x,z:south.z-15},{x:284,z:-234},{x:278,z:-353},
  {x:343,z:-497},{x:548,z:-768},{x:646,z:-933},{x:north.x,z:north.z+21},north,
].map(({x,z})=>new Vector3(x,0,z)));
export const channel=course.getSpacedPoints(96);
export const rideSeconds=42;
const {smoothstep,lerp}=MathUtils;
export function ferryPosition(from,t){
  const f=smoothstep(t,0,1);
  const sign=from===port?1:-1;
  const u=sign===1?f:1-f;
  const point=course.getPointAt(u),dir=course.getTangentAt(u);
  return {x:point.x,z:point.z,yaw:Math.atan2(dir.x*sign,dir.z*sign),
    speed:6*t*(1-t)*course.getLength()/rideSeconds};
}
function onPier(p){
  return terminals.find(s=>dist(p,landing(s))<3.1);
}
export function departure(p){
  if(p.mode!=='foot'||p.passage||p.paused||p.transfer||p.chat||p.cast||p.trip||p.meal)return;
  if(harborDeck(port,p.x,p.z)===undefined)return;
  const gate=onPier(p);
  if(gate)return gate;
  if(dist(p,berth(port,2.62,1.56))<1.22)return port;
  if(dist(p,berth(muiNgoc,1.15,-6.45))<2.2)return muiNgoc;
}
export function sail(p){
  const from=departure(p);
  if(!from||p.scenic)return false;
  const path=onPier(p)?[]:from===muiNgoc?[berth(from,0,-5.37),berth(from,0,7.52)]:[berth(from,2.8,8.96)];
  path.push(landing(from));
  p.mooredYaw=undefined;
  p.passage={from,to:otherPort(from),path,started:null,progress:0};
  Object.assign(p,{auto:false,dive:false,immersion:0,fast:false,view:false});
  return true;
}
export function stepPassage(p,dt){
  const trip=p.passage;
  if(trip.path.length){
    const q=trip.path[0];
    const d=dist(q,p),k=Math.min(1,dt*2.12/Math.max(d,.0001));
    if(d>.045)p.yaw=p.facing=Math.atan2(q.x-p.x,q.z-p.z);
    p.x=lerp(p.x,q.x,k);p.z=lerp(p.z,q.z,k);
    p.speed=2.12;p.pitch=.135;
    if(d<.045)trip.path.shift();
    if(trip.path.length)return;
    trip.started=p.seconds;
    p.mode='passenger';
  }
  const t=Math.min(1,(p.seconds-trip.started)/rideSeconds);
  trip.progress=t;
  Object.assign(p,ferryPosition(trip.from,t));
  if(t<1)return;
  const to=trip.to,exit=landing(to);
  const target=to===muiNgoc?berth(to,0,-6.2):berth(to,2.62,0);
  const yaw=Math.atan2(target.x-exit.x,target.z-exit.z);
  Object.assign(p,exit,{mode:'foot',speed:0,yaw,facing:yaw,pitch:.09,
    passage:null,notice:'Đã cập '+to.name,mooredYaw:p.yaw,noticeUntil:p.seconds+3,cameraArm:undefined});
}
export function finishPassage(p){
  if(!p.passage)return;
  p.passage.path.length=0;
  p.passage.started=p.seconds-rideSeconds-1;
  p.paused=false;
  stepPassage(p,0);
}
export function crossingView(p){
  const a=1.05*Math.cos(p.passage.progress*Math.PI*2.5);
  const yaw=p.yaw+a;
  const eye={x:p.x-13*Math.sin(yaw),z:p.z-13*Math.cos(yaw),y:p.clock.tide+6.2};
  const goal={x:p.x+4*Math.sin(p.yaw),z:p.z+4*Math.cos(p.yaw),y:p.clock.tide+1.1};
  return {eye,goal};
}
// Approximate the seaward compositions in the two captioned photographs.
// The vertical aim follows each horizon, without assuming a measured focal length.
export function photoView(site,aspect){
  const narrow=aspect<.86,island=site===port;
  const eye=island?berth(site,14.3,narrow?.81:2.26):berth(site,-9.3,narrow?-8.5:-6.43);
  const goal=island?berth(site,2.88,6.08):berth(site,-1.51,4.88);
  eye.y=island?2.97:4.59;
  goal.y=eye.y-dist(eye,goal)*(island?.197:.175);
  return {eye,goal};
}
export function harborView(site,time,aspect){
  const wide=aspect>1;
  const a=Math.sin(time*.071);
  const high=.5-.5*Math.cos(time*.115);
  const mainland=site===muiNgoc;
  if(mainland){
    // Oblique sweep between the quay, the wooded point and the fleet.
    const eye=berth(site,(wide?-5:12)+a*(wide?43:17),lerp(wide?57:52,wide?76:77,high));
    const goal=berth(site,4.8+.88*a,-3.56);
    eye.y=lerp(wide?26:23,47,high);
    goal.y=1.41;
    return {eye,goal};
  }
  // Approach from the fairway, then reveal the west apron and village.
  const eye=berth(site,(wide?-19:-7)+27*a,lerp(wide?53:48,wide?79:67,high));
  const goal=berth(site,-4.74,-2.7);
  eye.y=lerp(wide?15.6:17,wide?32:30,high);
  goal.y=2.16;
  return {eye,goal};
}
// Front-on QTV framing. Pan across the two landings on narrow screens.
export function quayView(seconds,aspect){
  const portrait=aspect<1;
  const u=portrait?-22+27*Math.sin(seconds*.092):-39+4*Math.sin(seconds*.07);
  const eye=berth(port,u-7+7*Math.sin(seconds*.067),portrait?117:88);
  const goal=berth(port,u,-6.8);
  eye.y=(portrait?23:18)+1.27*Math.sin(seconds*.12);
  goal.y=3.5;
  return {eye,goal};
}
export function peopleView(seconds,aspect){
  const narrow=aspect<.88;
  const eye=berth(port,10.23+.31*Math.sin(.16*seconds),narrow?6.61:2.62);
  const goal=berth(port,narrow?8.84:8.67,-1.41);
  eye.y=2.83;
  goal.y=2.025;
  return {eye,goal};
}
export function pierStart(p,id){
  const site=({
    'nguoi-van-gia':port,'toan-canh-van-gia':port,'doc-van-gia':port,'ke-van-gia':port,'anh-van-gia':port,'anh-mui-ngoc':muiNgoc,'flycam-van-gia':port,'ben-van-gia':port,'flycam-mui-ngoc':muiNgoc,
    'cho-mui-ngoc':muiNgoc,'ben-mui-ngoc':muiNgoc,'mui-ngoc':muiNgoc,'cang-mui-ngoc':muiNgoc,
  })[id];
  if(!terminals.includes(site))return;
  // On foot looking out along the pier. Keep the motorbike on the island.
  const yard=id==='cho-mui-ngoc';
  const slip=id==='doc-van-gia',walk=id==='ke-van-gia',cast=id==='nguoi-van-gia';
  const point=cast?berth(site,11.38,-2.45):slip?berth(site,ramp.u-1,-ramp.z-4.4):walk?berth(site,20.12,-2.85):
    yard?berth(site,35.64,-11.96):entrance(site);
  const target=cast?berth(site,8.87,-2.48):slip?berth(site,ramp.u+1,-ramp.z+8):walk?berth(site,2.75,-2):
    site===port?berth(site,2.23,10.6):yard?berth(site,42,-6.8):berth(site,-1,7.56);
  const yaw=Math.atan2(target.x-point.x,target.z-point.z);
  Object.assign(p,point,{mode:'foot',yaw,facing:yaw,speed:0,suit:false,pitch:.119});
  return site;
}


// The anchored row leaves the island speedboat and the passenger fairway clear.
export const harborBoats=terminals.flatMap(site=>{
  const island=site===port;
  const positions=island?[
    [-12.6,9.2,-.45,0],[-31.1,13.7,1.43,2],[-42.2,10.4,1.36,4],
    [-55,3.8,1.43,2],[-58.2,17.4,-1.47,4],[-61,9.5,1.39,2],[-67,1.4,1.42,2],
    [-69,19.6,-1.45,4],[-71,7.15,1.45,2],[-79,12.8,1.52,2],[-86,.65,-1.49,1],[-94,17.2,1.41,4],
  ]:[
    [35.76,3.81,-.12],[38.64,3.65,-.12],[41.52,3.48,-.12],[44.4,3.23,-.12],[47.28,3.07,-.12],
    [-25,28,.28],[-21.8,29,.28],[-18.6,30,.28],[-44,41,-.47],[-40.7,39.3,-.47],
    [-12,53,.53],[-8.9,54.75,.53],[-5.8,56.5,.53],[8,34,-.71],[10.6,31.7,-.71],
    [21.5,20,.31],[24.7,21,.31],[27.9,22,.31],[31.1,23,.31],
    [37,49,-.37],[40.3,47.8,-.37],[43.6,46.6,-.37],[46.9,45.4,-.37],
    [51,10.9,.69],[54,13.2,.69],[57,15.5,.69],[60,17.8,.69],
    [66,31,-.64],[69.1,29,-.64],[-55,68,.7],
  ];
  return positions.map(([u,w,angle,kind],i)=>{
    const scale=island?(kind===2?.89:kind===4?.73:.82):1;
    return {...berth(site,u,w),site,yaw:site.yaw+angle,scale,index:kind??i%3,
      width:scale*(kind===2?1.92:2.56),length:scale*(kind===2?6.36:kind===4?8.6:7.8)};
  });
});
// Low coasters visible beyond the fishing fleet in the Vạn Gia photograph.
export const coasters=[
  [-152,110,1.47],[-109,102,-1.39],[-69,134,1.1],[-35,120,1.47],[61,105,1.79],
].map(([u,w,yaw])=>({...berth(port,u,w),yaw,width:4.65,length:22.3}));
const postObstacles=mooringPosts.map(({u,z})=>({...berth(port,u,-z),width:2.76,length:2.8,post:true,yaw:0}));
export const pierVessels=harborBoats.concat(coasters,postObstacles,terminals.map(s=>({
  ...serviceDock(s),width:2.5,length:8.6,yaw:0,
})));
