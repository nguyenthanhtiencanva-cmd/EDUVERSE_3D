import {CatmullRomCurve3,Euler,MathUtils,Vector3} from 'three';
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
// Passenger ferry at the far end of the same pontoon. The wider hull needs
// its own approach past the fishing boats, away from the drivable launch.
export const ferryBerth=site=>site===port?berth(site,-5.46,19.44):berth(site,5.87,16.89);
export const ferryGate=site=>site===port?berth(site,-4.22,9.62):berth(site,4.42,7.46);
const ferryLane=new CatmullRomCurve3([
  ferryBerth(port),berth(port,-5.46,39),{x:275,z:-249},{x:272,z:-355},{x:327,z:-503},
  {x:536,z:-770},{x:561,z:-910},berth(muiNgoc,-49,82),berth(muiNgoc,-32,64),
  berth(muiNgoc,-19.5,45.3),berth(muiNgoc,-4.44,33.1),berth(muiNgoc,3.68,25.75),berth(muiNgoc,5.87,21.34),ferryBerth(muiNgoc),
].map(({x,z})=>new Vector3(x,0,z)));
// Durations are game time, not a timetable.
export const crossings={
  cano:{label:'Ca nô',seconds:42,curve:course,walk:1.55},
  ferry:{label:'Phà',seconds:72,curve:ferryLane,walk:2.05},
};
export const rideSeconds=crossings.cano.seconds;
const {smoothstep,lerp}=MathUtils;
export function ferryPosition(from,t,kind='cano'){
  const {curve,seconds}=crossings[kind];
  const f=smoothstep(t,0,1);
  const sign=from===port?1:-1;
  const u=sign===1?f:1-f;
  const point=curve.getPointAt(u),dir=curve.getTangentAt(u);
  return {x:point.x,z:point.z,yaw:Math.atan2(dir.x*sign,dir.z*sign),
    speed:6*t*(1-t)*curve.getLength()/seconds};
}
function onPier(p){
  return terminals.find(s=>dist(p,landing(s))<3.1||dist(p,ferryGate(s))<2.8);
}
export function departure(p){
  if(p.mode!=='foot'||p.passage||p.paused||p.transfer||p.chat||p.cast||p.trip||p.meal)return;
  if(harborDeck(port,p.x,p.z)===undefined)return;
  const gate=onPier(p);
  if(gate)return gate;
  if(dist(p,berth(port,2.62,1.56))<1.22)return port;
  if(dist(p,berth(muiNgoc,1.15,-6.45))<2.2)return muiNgoc;
}
export function sail(p,kind='cano'){
  const from=departure(p);
  if(!from||p.scenic||!Object.hasOwn(crossings,kind))return false;
  p.moored=null;
  const path=[];
  if(!onPier(p)){
    if(from===muiNgoc)path.push(berth(from,0,-5.37),berth(from,0,7.28));
    else path.push(berth(from,2.72,9.63));
  }else if(from===port&&p.z>port.z-9.2)path.push(berth(from,2.72,9.63));
  else if(from===muiNgoc&&p.x>from.x-6.46)path.push(berth(from,0,7.28));
  path.push(kind==='ferry'?ferryGate(from):landing(from));
  p.passage={from,to:otherPort(from),path,kind,started:null,progress:0,deck:false};
  Object.assign(p,{boarding:false,auto:false,dive:false,immersion:0,fast:false,view:false,speed:0,suit:false,blend:0});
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
    if(trip.ashore){leavePier(p);return;}
    trip.started=p.seconds+crossings[trip.kind].walk;
    p.mode='passenger';
  }
  const {seconds,walk}=crossings[trip.kind];
  const elapsed=p.seconds-trip.started;
  const t=MathUtils.clamp(elapsed/seconds,0,1);
  trip.progress=t;
  Object.assign(p,ferryPosition(trip.from,t,trip.kind));
  if(elapsed<0){
    trip.gangway={site:trip.from,boarding:true,fraction:1+elapsed/walk};
    return;
  }
  if(elapsed<seconds){
    trip.gangway=null;
    return;
  }
  if(elapsed<seconds+walk){
    trip.gangway={site:trip.to,boarding:false,fraction:1-(elapsed-seconds)/walk};
    return;
  }
  trip.gangway=null;
  const {to,kind}=trip;
  p.moored={site:to,kind,yaw:p.yaw};
  if(kind==='ferry'){
    const exit=ferryGate(to),goal=landing(to);
    const yaw=Math.atan2(goal.x-exit.x,goal.z-exit.z);
    trip.ashore=true;
    trip.path.push(goal);
    Object.assign(p,exit,{mode:'foot',speed:0,yaw,facing:yaw,pitch:.09,cameraArm:undefined});
  }else leavePier(p);
}
function leavePier(p){
  const {to}=p.passage,exit=landing(to);
  const target=to===muiNgoc?berth(to,0,-6.2):berth(to,2.62,0);
  const yaw=Math.atan2(target.x-exit.x,target.z-exit.z);
  Object.assign(p,exit,{mode:'foot',speed:0,yaw,facing:yaw,pitch:.09,
    passage:null,notice:'Đã cập '+to.name,noticeUntil:p.seconds+4,cameraArm:undefined,
    suit:false,view:false,paused:false});
}
export function boardPassage(p){
  if(!p.passage||p.passage.ashore||(!p.passage.path.length&&!p.passage.gangway?.boarding))return;
  p.passage.path.length=0;
  p.passage.started=p.seconds;
  p.mode='passenger';
  p.paused=false;
  stepPassage(p,0);
}
export function finishPassage(p){
  if(!p.passage)return;
  const {from,to,kind}=p.passage;
  p.moored={site:to,kind,yaw:ferryPosition(from,1,kind).yaw};
  leavePier(p);
}
// Shared by the hull and the player to keep the passenger on the deck.
export function vesselPose(kind,t,y,speed){
  const ferry=kind==='ferry';
  return {y,pitch:(ferry?.009:.018)*Math.cos(t*1.4)-(ferry?.00035:.002)*speed,
    roll:(ferry?.012:.026)*Math.sin(t)};
}
// One pair of endpoints drives both the hinged boarding bridge and the feet.
// Its shore end follows the pontoon at Mũi Ngọc and the fixed quay at Vạn Gia.
export function gangwayPose(p,hull){
  const {site,boarding,fraction}=p.passage.gangway;
  const island=site===port,ferry=p.passage.kind==='ferry';
  const gate=ferry?ferryGate(site):landing(site);
  const shore=new Vector3(gate.x,harborDeck(port,gate.x,gate.z,p.clock.tide)+.035,gate.z);
  const end=ferry
    ? new Vector3(0,.964,boarding?-6.19:6.19)
    : island?new Vector3(boarding?.6:-.6,.97,boarding?-3.09:3.09)
      :new Vector3(boarding?1.31:-1.31,.88,boarding?-1.08:.71);
  end.applyEuler(new Euler(hull.pitch,p.yaw,hull.roll,'YXZ'));
  end.add(new Vector3(p.x,hull.y,p.z));
  const delta=end.clone().sub(shore);
  const heading=Math.atan2(delta.x,delta.z);
  const feet=shore.clone().lerp(end,MathUtils.clamp(fraction,0,1));
  return {shore,end,feet,heading,yaw:heading+(boarding?0:Math.PI),
    slope:-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),length:delta.length()};
}

export function crossingView(p,aspect=1){
  const {progress,kind,deck}=p.passage;
  const ferry=kind==='ferry',tide=p.clock.tide;
  if(p.passage.gangway){
    const {site}=p.passage.gangway;
    const gate=ferry?ferryGate(site):landing(site);
    const d=Math.max(1,.8/aspect);
    const goal={x:lerp(gate.x,p.x,ferry?.17:.32),y:1.57+tide*.63,z:lerp(gate.z,p.z,ferry?.17:.32)};
    const eye={x:goal.x+d*(site===port?(ferry?5:-4.45):3.9),y:goal.y+2.05*d,
      z:goal.z+d*(site===port?(ferry?1.6:2.6):(ferry?3.42:-3.53))};
    return {eye,goal};
  }
  const yaw=p.yaw+(deck?0:1.05*Math.cos(progress*Math.PI*2.5));
  const reach=deck?(ferry?7.9:5.93):(ferry?21:13)*Math.max(1,.68/aspect);
  const ahead=deck?(ferry?-.55:-1.52):Math.min(2,aspect*1.42);
  const h=deck?(ferry?6.4:2.72):(ferry?10:6.2)*Math.max(1,.68/aspect);
  const eye={x:p.x-reach*Math.sin(yaw),z:p.z-reach*Math.cos(yaw),y:tide+h};
  const goal={x:p.x+ahead*Math.sin(p.yaw),z:p.z+ahead*Math.cos(p.yaw),y:tide+(ferry?(deck?4.27:2.1):1.1)};
  if(deck&&!ferry){
    // Look through the open stern toward the player's seat.
    for(const q of [goal,eye]){q.x+=.51*Math.cos(yaw);q.z-=.51*Math.sin(yaw);}
    eye.y=tide+2.47;
  }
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
export const pierVessels=harborBoats.concat(coasters,postObstacles,terminals.flatMap(s=>[
  {...serviceDock(s),width:2.5,length:8.6,yaw:0},
  {...ferryBerth(s),width:4.7,length:13.6,yaw:s.yaw},
]));
