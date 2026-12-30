import {CatmullRomCurve3,Euler,MathUtils,Vector3} from 'three';
import {cabinRoute,threshold,cabinPose} from './cabinMotion.js';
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
  cano:{label:'Ca nô',seconds:42,curve:course,walk:1.8,fare:20,gate:'A',place:'Ghế A1'},
  ferry:{label:'Phà',seconds:72,curve:ferryLane,walk:2.3,fare:10,gate:'B',place:'Boong trên'},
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
export const readers=terminals.flatMap(site=>Object.keys(crossings).map(kind=>{
  const q=kind==='ferry'?ferryGate(site):landing(site);
  const dock=ferryPosition(site,0,kind);
  const yaw=Math.atan2(dock.x-q.x,dock.z-q.z);
  // Leave the full east-west footpath behind the readers on the T-head.
  const [right,ahead]=site===muiNgoc?[.57,.42]:kind==='cano'?[.694,.21]:[.529,.577];
  const x=q.x-right*Math.cos(yaw)+ahead*Math.sin(yaw);
  const z=q.z+right*Math.sin(yaw)+ahead*Math.cos(yaw);
  return {x,z,yaw,site,kind,right,ahead,type:'reader',low:true,radius:.124};
}));
export const scanTime=2.03;
export const passedGate=p=>p.passage?.check!=null&&p.seconds-p.passage.check>scanTime*.49;
function onPier(p){
  return terminals.find(s=>dist(p,landing(s))<3.1||dist(p,ferryGate(s))<2.8);
}
export function departure(p){
  if(p.mode!=='foot'||p.passage||p.paused||p.transfer||p.chat||p.cast||p.trip||p.meal)return;
  if(harborDeck(port,p.x,p.z)===undefined)return;
  const gate=onPier(p);
  if(gate)return gate;
  if(dist(p,berth(port,2.62,1.56))<1.22)return port;
  if(dist(p,berth(muiNgoc,1.15,-6.45))<2.2||dist(p,berth(muiNgoc,-2.68,-6.52))<1.12)return muiNgoc;
}
// Vé một lượt dùng xu trong phiên, độc lập với nhật ký vỏ sò và tour ngắm vịnh.
export const travelCredit=60;
export const balance=p=>p.portCoins??travelCredit;
export function buyTicket(p,kind){
  const from=departure(p);
  if(!from||p.scenic||p.ticket||!Object.hasOwn(crossings,kind))return false;
  const {gate,fare}=crossings[kind];
  if(balance(p)<fare)return false;
  p.portCoins=balance(p)-fare;
  p.ticketNumber=(p.ticketNumber??0)+1;
  p.ticket={from,to:otherPort(from),kind,fare,code:(from===port?'VG':'MN')+gate+'-'+String(p.ticketNumber).padStart(3,'0')};
  return true;
}
export function refundTicket(p){
  if(!p.ticket||p.ticket.from!==departure(p))return false;
  p.portCoins=balance(p)+p.ticket.fare;
  p.ticket=null;
  return true;
}
export function refill(p){
  if(!departure(p)||p.ticket||balance(p)>=Math.max(...Object.values(crossings).map(c=>c.fare)))return false;
  p.portCoins=travelCredit;
  return true;
}
export function sail(p,kind='cano'){
  const from=departure(p),ticket=p.ticket;
  if(!from||p.scenic||!ticket||ticket.from!==from||ticket.kind!==kind)return false;
  p.moored=null;
  const path=[];
  if(!onPier(p)){
    if(from===muiNgoc){
      if(p.z>from.z+1.3)path.push(berth(from,-1.06,-6.36));
      path.push(berth(from,0,-5.37),berth(from,0,7.28));
    }
    else path.push(berth(from,2.72,9.63));
  }else if(from===port&&p.z>port.z-9.2)path.push(berth(from,2.72,9.63));
  else if(from===muiNgoc&&p.x>from.x-6.46)path.push(berth(from,0,7.28));
  path.push(kind==='ferry'?ferryGate(from):landing(from));
  p.passage={from,to:ticket.to,ticket,path,kind,started:null,progress:0,deck:false,
    entry:cabinRoute(from,kind,true),exit:cabinRoute(ticket.to,kind,false)};
  p.ticket=null;p.selection=null;
  Object.assign(p,{boarding:false,auto:false,dive:false,immersion:0,fast:false,view:false,speed:0,suit:false,blend:0});
  return true;
}
export function stepPassage(p,dt){
  const trip=p.passage;
  const {seconds,walk}=crossings[trip.kind];
  if(trip.path.length){
    const q=trip.path[0];
    const d=dist(q,p),k=Math.min(1,dt*1.82/Math.max(d,.0001));
    if(d>.025){
      const target=Math.atan2(q.x-p.x,q.z-p.z);
      const turn=angle=>angle+Math.atan2(Math.sin(target-angle),Math.cos(target-angle))*(1-Math.exp(-11*dt));
      p.yaw=turn(p.yaw);p.facing=turn(p.facing);
    }
    p.x=lerp(p.x,q.x,k);p.z=lerp(p.z,q.z,k);
    p.speed=1.82;p.pitch=.135;
    if(k===1)trip.path.shift();
    if(trip.path.length)return;
    if(trip.ashore){leavePier(p);return;}
    trip.check=p.seconds;
    trip.reader=readers.find(r=>r.site===trip.from&&r.kind===trip.kind);
    p.speed=0;
  }
  if(trip.check!=null){
    const a=trip.reader.yaw-p.facing;
    p.yaw=p.facing+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-6*dt));
    if(p.seconds-trip.check<scanTime)return;
    trip.check=null;
    trip.started=p.seconds+walk+trip.entry.total;
    p.mode='passenger';
  }
  const elapsed=p.seconds-trip.started;
  const t=MathUtils.clamp(elapsed/seconds,0,1);
  trip.progress=t;
  Object.assign(p,ferryPosition(trip.from,t,trip.kind));
  trip.gangway=null;trip.inside=null;
  if(elapsed < -trip.entry.total){
    trip.gangway={site:trip.from,boarding:true,fraction:1+(elapsed+trip.entry.total)/walk};
    return;
  }
  if(elapsed<0){
    trip.inside={route:trip.entry,time:elapsed+trip.entry.total};
    return;
  }
  if(elapsed<seconds)return;
  const arrival=elapsed-seconds;
  if(arrival<trip.exit.total){
    trip.inside={route:trip.exit,time:arrival};
    return;
  }
  if(arrival<trip.exit.total+walk){
    trip.gangway={site:trip.to,boarding:false,fraction:1-(arrival-trip.exit.total)/walk};
    return;
  }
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
export function onBoarding(trip){
  return !!trip&&!trip.ashore&&!!(trip.path.length||trip.check!=null||trip.gangway?.boarding||trip.inside?.route.boarding);
}
export function atSea(p){
  const trip=p.passage;
  return p.mode==='passenger'&&!!trip&&!trip.gangway&&!trip.inside;
}
export function boardPassage(p){
  if(!onBoarding(p.passage))return;
  p.passage.path.length=0;
  p.passage.check=null;
  p.passage.started=p.seconds;
  p.mode='passenger';
  p.paused=false;
  stepPassage(p,0);
}
// Skip only the sea crossing. Keep the walk out of the ship at the destination.
export function dockPassage(p){
  if(!atSea(p))return false;
  p.passage.started=p.seconds-crossings[p.passage.kind].seconds-1e-8;
  p.paused=false;
  stepPassage(p,0);
  return true;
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
export function gangwayPose(p,hull,stage=p.passage.gangway){
  const {site,boarding,fraction}=stage;
  const ferry=p.passage.kind==='ferry';
  const gate=ferry?ferryGate(site):landing(site);
  const shore=new Vector3(gate.x,harborDeck(port,gate.x,gate.z,p.clock.tide)+.035,gate.z);
  const end=new Vector3().fromArray(threshold(site,p.passage.kind,boarding));
  end.applyEuler(new Euler(hull.pitch,p.yaw,hull.roll,'YXZ'));
  end.add(new Vector3(p.x,hull.y,p.z));
  const delta=end.clone().sub(shore);
  const heading=Math.atan2(delta.x,delta.z);
  const feet=shore.clone().lerp(end,MathUtils.clamp(fraction,0,1));
  return {shore,end,feet,heading,yaw:heading+(boarding?0:Math.PI),
    slope:-Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),length:delta.length()};
}

const autoOrbit=t=>.94*Math.cos(t*Math.PI*2.5)+.29*Math.sin(t*12);
export function orbitPassage(p,dx,dy){
  if(!atSea(p)||p.paused||p.passage.deck)return;
  const trip=p.passage;
  trip.orbit=(trip.orbit??autoOrbit(trip.progress))-.007*dx;
  trip.elevation=MathUtils.clamp((trip.elevation??0)+.024*dy,-2,7);
}
export function crossingView(p,aspect=1){
  const {progress,kind,deck}=p.passage;
  const ferry=kind==='ferry',tide=p.clock.tide;
  const inside=p.passage.inside;
  if(inside){
    const {route,time}=inside;
    const {feet}=cabinPose(route,time);
    const local=(x,y,z)=>({x:p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),
      z:p.z+z*Math.cos(p.yaw)-x*Math.sin(p.yaw),y:y+tide});
    const scale=Math.max(1,.64/aspect);
    if(ferry){
      const dir=route.boarding?-1:1;
      const eye=local(-3.51*scale,feet.y+2.98,feet.z+dir*3.55*scale);
      return {eye,goal:local(feet.x,feet.y+.91,feet.z)};
    }
    // View down the central aisle from the open transom, below the canopy.
    const forward=feet.z>1?MathUtils.smoothstep(feet.z,1,2.8):0;
    return {eye:local(lerp(.06,-3.8,forward),lerp(1.86,3.1,forward),lerp(-4.49,4.38,forward)),
      goal:local(feet.x*.84,feet.y+.79,feet.z)};
  }
  if(p.passage.gangway){
    const {site}=p.passage.gangway;
    const gate=ferry?ferryGate(site):landing(site);
    const d=Math.max(1,.8/aspect);
    const goal={x:lerp(gate.x,p.x,ferry?.17:.32),y:1.57+tide*.63,z:lerp(gate.z,p.z,ferry?.17:.32)};
    const eye={x:goal.x+d*(site===port?(ferry?5:-4.45):3.9),y:goal.y+2.05*d,
      z:goal.z+d*(site===port?(ferry?1.6:2.6):(ferry?3.42:-3.53))};
    return {eye,goal};
  }
  const yaw=p.yaw+(deck?0:(p.passage.orbit??autoOrbit(progress)));
  const reach=deck?(ferry?7.9:5.78):(ferry?21:13)*Math.max(1,.745/aspect);
  const ahead=deck?(ferry?-.55:-1.52):Math.min(2,aspect*1.42);
  const h=deck?(ferry?5.63:2.72):(ferry?8.4:4.96)*Math.max(1,.68/aspect)+.37*Math.sin(progress*22)+(p.passage.elevation??0);
  const eye={x:p.x-reach*Math.sin(yaw),z:p.z-reach*Math.cos(yaw),y:tide+h};
  const goal={x:p.x+ahead*Math.sin(p.yaw),z:p.z+ahead*Math.cos(p.yaw),y:tide+(ferry?(deck?4.27:2.1):1.1)};
  if(deck&&!ferry){
    // Look through the open stern toward the player's seat.
    for(const q of [goal,eye]){q.x+=.51*Math.cos(yaw);q.z-=.51*Math.sin(yaw);}
    eye.y=tide+2.23;
  }
  if(deck&&ferry){
    eye.x-=.87*Math.cos(yaw);eye.z+=.87*Math.sin(yaw);
    goal.x-=1.78*Math.cos(yaw);goal.z+=1.78*Math.sin(yaw);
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
// A north-up perspective matching the centre of the cropped satellite view.
// Offset south by a few centimetres to keep the camera up-vector unambiguous.
export function pierPlan(aspect){
  const narrow=aspect<1;
  const aim=berth(muiNgoc,3,narrow?-22:-48.3);
  // Limit the east-west field on landscape phones to the modelled hillside.
  const height=narrow?Math.max(154,91/aspect):Math.max(108,Math.min(168,1.64+300/aspect));
  return {eye:{...aim,y:height,z:aim.z+.05},goal:{...aim,y:1.64}};
}
export function harborView(site,time,aspect){
  const wide=aspect>1;
  const a=Math.sin(time*.071);
  const high=.5-.5*Math.cos(time*.115);
  const mainland=site===muiNgoc;
  if(mainland){
    // Oblique sweep between the quay, the wooded point and the fleet.
    const eye=berth(site,(wide?-39:-18)+a*(wide?52:23),lerp(wide?47:49,wide?64:69,high));
    const goal=berth(site,6+5*a,wide?-26:-12);
    eye.y=lerp(wide?39:31,72,high);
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
    'mat-bang-mui-ngoc':muiNgoc,'san-mui-ngoc':muiNgoc,'cho-mui-ngoc':muiNgoc,'ben-mui-ngoc':muiNgoc,'mui-ngoc':muiNgoc,'cang-mui-ngoc':muiNgoc,
  })[id];
  if(!terminals.includes(site))return;
  // On foot looking out along the pier. Keep the motorbike on the island.
  const yard=id==='cho-mui-ngoc',forecourt=id==='san-mui-ngoc';
  const slip=id==='doc-van-gia',walk=id==='ke-van-gia',cast=id==='nguoi-van-gia';
  const point=forecourt?berth(site,5,-43):cast?berth(site,11.38,-2.45):slip?berth(site,ramp.u-1,-ramp.z-4.4):walk?berth(site,20.12,-2.85):
    yard?berth(site,35.64,-11.96):entrance(site);
  const target=forecourt?berth(site,-2,-7):cast?berth(site,8.87,-2.48):slip?berth(site,ramp.u+1,-ramp.z+8):walk?berth(site,2.75,-2):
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
    // A few skiffs along the wall, with the working fleet concentrated at the slip.
    [35.76,3.81,-.12],[39.36,3.53,-.12],[43.21,3.29,-.12],[46.42,3.15,-.12],
    [19,11.8,-.23],[53,5,.22],[87,28,.61],[-22,70,-1.06],[-56,39,-.34],
  ];
  return positions.map(([u,w,angle,kind],i)=>{
    const scale=island?(kind===2?.89:kind===4?.73:.82):i<4?.88:.76;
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
