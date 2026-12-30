import {terminals,pierPlan,pierStart,harborView,photoView,quayView,peopleView} from './harborTrip.js';
import {dongApron,wallInset} from './eastCoast.js';
import {terrace,sites,beaches,dist,closest,port,route} from './island.js';
import {pose,end} from './benHen.js';
import {yard} from './household.js';
import {berth,muiNgoc} from './harbors.js';

export const lighthouse=sites.find(s=>s.kind==='lighthouse');
export const shores=beaches.map(s=>({...s,size:1}));
export const [dong,hen]=shores;
// Các neo phụ là đạo cụ mô phỏng, chừa luồng ca nô và đường kéo lưới của tàu Bình Minh.
export const fleet=[[hen,28,62,.86],[hen,-48,71,-1.07],[hen,47,90,-.74],
  [dong,-19,34,-.93],[dong,22,43,1.4],[dong,46,57,.73],
  [{...lighthouse,size:1,yaw:1.1},-24,62,.95]].map(([s,u,v,a],i)=>({
    ...yard(s,u,v),yaw:s.yaw+a,width:2.65,length:7.9,bank:0,index:i,type:'anchored',
  }));

// Dò từ bờ ra biển ở độ sâu mong muốn. Tính lại khi triều thay đổi.
export function profile(land,s,u,level){
  const mid=s===dong?land.dongShore(u):0;
  let a=mid-14,b=mid+27;
  for(let i=0;i<11;i++){
    const t=(a+b)*.5,q=yard(s,u,t);
    if(land.height(q.x,q.z)>level)a=t;else b=t;
  }
  return (a+b)*.5;
}
export function bather(land,s,i,time,tide){
  const swim=i<3;
  const phase=time*(swim?.148:.198)+i*1.84;
  const u=[-4,9,1,-5,6][i]+Math.sin(phase)*(swim?4.9:2.6);
  const depth=[1.63,1.86,2.72,.36,.14][i]+Math.sin(phase*.73)*.077;
  const v=profile(land,s,u,tide-depth);
  const yaw=s.yaw+Math.PI*.5+(s===dong?-.245:-.085)+Math.PI*(.5-.5*Math.tanh(5*Math.cos(phase)));
  return {...yard(s,u,v),yaw,swim,speed:Math.abs(Math.cos(phase))};
}

// A passing swimmer yields toward deeper water. Waders step back toward dry sand.
export function giveWay(q,s,land,p,previous,dt){
  const distance=dist(p,q);
  const influence=Math.max(0,Math.min(1,(3.45-distance)/2.1));
  const avoid=p.immersion>.8?0:influence*influence*(3-2*influence);
  const prior=Math.abs(previous);
  const k=prior+(avoid-prior)*(1-Math.exp(-dt*(avoid>prior?7:2.1)));
  if(k<.001)return 0;
  const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  const along=(q.x-p.x)*dx+(q.z-p.z)*dz;
  const side=previous?Math.sign(previous):q.swim?(along<-.76&&p.clock.tide-land.height(q.x-dx*1.85,q.z-dz*1.85)>1.24?-1:1):-1;
  const offset=side*(q.swim?1.85:1.29)*k;
  q.x+=dx*offset;q.z+=dz*offset;
  return side*k;
}

export function coastalLots(land,add){
  land.racks=[];
  land.skiff=null;
  for(const s of shores){
    const east=s===dong;
    for(const u of east?[21,33,-27]:[37,-45]){
      const v=east&&u<0?-30:(east?-24:-20)+.13*u;
      const q=yard(s,u,v);
      const hut=add('house'+(u>26?1:0),q.x,q.z,.96,s.yaw+(u>0?-.14:.24),4.94);
      if(hut)hut.fisher=true;
    }
    // Giàn lưới và sọt cá ở phía trong bãi, cách khu bơi.
    for(const [u,v] of east?[[13,-5],[29,-8],[-19,-14]]:[[12,-3],[-38,-9],[29,-4]]){
      const q=yard(s,u,v);
      const rack=add('netRack',q.x,q.z,1,s.yaw,1.86);
      if(!rack)continue;
      Object.assign(rack,{width:3.62,length:1.27,shore:s});
      land.racks.push(rack);
      // Thuyền kéo lên cát nằm dọc bờ, bên ngoài hành lang xuống biển.
      if(s===hen&&u===12){
        const center=yard(rack,1.9,4.5);
        const boat=add('skiff',center.x,center.z,1,rack.yaw,2.18);
        if(boat){
          Object.assign(boat,{width:4.28,length:1.38,rack});
          const ground=(u,v)=>{const q=yard(boat,u,v);return land.height(q.x,q.z);};
          boat.roll=Math.atan2(ground(1.5,0)-ground(-1.5,0),3);
          boat.pitch=Math.atan2(ground(0,-.66)-ground(0,.66),1.32);
          land.skiff=boat;
        }
      }
    }
  }
}
export function coastalTrees(land,add,obstacles){
  // The first rank follows the treeline rather than a straight row in front of the houses.
  for(let i=-15;i<50;i++)for(let j=0;j<5;j++){
    const u=i*3.1+1.18*j+Math.sin(i*72),v=land.dongShore(u)-dongApron(u)-j*3.2+.84*Math.cos(17*i+j);
    const q=yard(dong,u,v);
    if(Math.abs(u)<5||land.nearby(q).some(o=>dist(o,q)<(o.radius??1)+1.58))continue;
    add('casuarina',q.x,q.z,.68+.11*(j%3)+.17*Math.cos(i*7+j),i*7.66+j,.21);
  }
  // Two hauled-out fishing boats, clear of the bathing corridor and the nets.
  for(const [u,v,a,size] of [[-32,-6.95,.22,1],[-39,-8.7,-.37,.79]]){
    const q=yard(dong,u,land.dongShore(u)+v);
    const boat=add('skiff',q.x,q.z,size,dong.yaw+a,2.15*size);
    if(!boat)continue;
    const level=(x,z)=>{const p=yard(boat,x,z);return land.height(p.x,p.z);};
    Object.assign(boat,{width:4.28*size,length:1.38*size,
      roll:Math.atan2(level(1.5,0)-level(-1.5,0),3*size),
      pitch:Math.atan2(level(0,-.66)-level(0,.66),1.32*size)});
  }
  land.revetment=[];
  for(let u=-104;u<=-56;u+=2){
    const q=yard(dong,u,land.dongShore(u)-wallInset(u));
    const a=land.revetment.at(-1);
    land.revetment.push({...q,h:land.height(q.x,q.z)});
    if(a)obstacles.push({type:'revetment',x:(q.x+a.x)/2,z:(q.z+a.z)/2,
      width:dist(q,a),length:.45,radius:dist(q,a)/2,yaw:Math.atan2(a.z-q.z,q.x-a.x)});
  }
  for(let i=0;i<190;i++){
    const u=-102+i*.29+1.3*Math.sin(i*13),v=land.dongShore(u)-2.46+2.39*Math.cos(i*21);
    const q=yard(dong,u,v),size=.46+.31*Math.cos(i*17)+.56*(i%5===0);
    add('granite',q.x,q.z,size,2.31*i,.77*size);
  }
  // Low outcrop in the swash. Exposed stones have collision even when the tide retreats.
  for(let j=0;j<13;j++){
    const u=-56+.15*j+.47*Math.cos(7*j),q=yard(dong,u,land.dongShore(u)+j*.96);
    const size=1.07+.25*Math.sin(12*j);
    add('granite',q.x,q.z,size,j*1.31,.73*size);
  }
  // Sample the actual shoreline around the headland, including its landward vegetation.
  for(let i=0;i<120;i++){
    const a=i*2.4;
    for(let j=0;j<3;j++){
      const d=11+((i*17+j*11)%47);
      const x=lighthouse.x+d*Math.sin(a),z=lighthouse.z+d*Math.cos(a);
      const h=land.height(x,z);
      if(h>.12&&h<1.84){
        const size=1.56+.85*Math.sin(i*17+j);
        add('granite',x,z,size,a,.72*size);
      }else if(h>1.88&&dist({x,z},land.tower)>9.4&&Math.abs(z-lighthouse.z)>6.6)
        add('tree',x,z,.53+.23*Math.cos(i*5+j),a,.23);
    }
  }
}
export function shoreWorker(land,p,i){
  if(p.clock.hour<5.2||p.clock.hour>18.7||!land.racks.length||p.trip||p.room?.inside)return null;
  const shore=closest(p,shores);
  const rack=land.racks.find(o=>o.shore===shore);
  if(!rack||dist(p,rack)>62)return null;
  if(i===1&&land.skiff?.rack===rack){
    // Đem lưới từ giàn xuống thuyền, dừng làm việc rồi quay lại.
    const t=p.seconds%24;
    const leg=t<12?t:t-12;
    const progress=Math.min(1,leg/2.8);
    const f=t<12?progress:1-progress;
    const walking=leg<2.8;
    const q=yard(rack,1.04+.86*f,1.15+2.16*f);
    const yaw=rack.yaw+(t<12?0:Math.PI)+(walking?Math.atan2(.86,2.16):0);
    return {...q,yaw,walking,clip:walking?'Walk':leg<9?'Tend':'Idle',pace:.77,
      net:leg<9&&!walking};
  }
  const t=p.seconds*.41+i*2.5;
  const walk=i===1&&Math.abs(Math.cos(t))>.32;
  const q=yard(rack,i===0?-.62:1.15+Math.sin(t)*.82,i===0?1.01:2.5);
  return {...q,yaw:rack.yaw+(walk?Math.sign(Math.cos(t))*Math.PI*.5:Math.PI+.15*Math.sin(t)),
    clip:walk?'Walk':i===0?(Math.sin(t*.45)>.35?'Idle':'Tend'):'Idle',walking:walk};
}
const viewpoints=[hen,dong,lighthouse,...terminals];
export function flightSite(p){
  return viewpoints.find(s=>dist(p,s)<97);
}
export function startFlight(p,photo=false,overview=false){
  const site=flightSite(p);
  if(!p.scenic||!site)return;
  p.photoView=photo&&terminals.includes(site);
  p.overview=!photo&&(site===port||site===muiNgoc&&overview==='plan')?overview:false;
  p.flightSite=site;
  p.flightStart=p.seconds;
  p.aerial=true;
}
export function dronePose(p,seconds,aspect){
  if(p.photoView)return photoView(p.flightSite,aspect);
  const time=seconds-p.flightStart;
  if(p.overview==='plan')return pierPlan(aspect);
  if(p.overview==='people')return peopleView(time,aspect);
  if(p.overview==='quay')return quayView(time,aspect);
  const drift=Math.sin(time*.084);
  if(terminals.includes(p.flightSite))return harborView(p.flightSite,time,aspect);
  if(p.flightSite===lighthouse){
    const arc=-.36+.43*Math.sin(time*.066);
    // Rise from the front elevation to the overhead view of the roof and the cliff.
    const rise=(.5-.5*Math.cos(time*.125))**2;
    const distance=Math.max(29,36/aspect);
    const goal={x:terrace.x,z:terrace.z+9.8,y:terrace.h+9.35-5.4*rise};
    const eye={x:goal.x-distance*Math.cos(arc),z:goal.z+distance*Math.sin(arc),
      y:terrace.h+15.9+3*drift+21*rise+Math.max(0,distance-29)*.28};
    return {eye,goal};
  }
  if(p.flightSite===dong){
    const eye=yard(dong,-93+8*drift,-1.5+2*drift);
    const goal=yard(dong,48+12*drift,aspect<.86?-18:16);
    eye.y=25+2*drift;
    goal.y=aspect<.86?-31:-36;
    return {eye,goal};
  }
  const eye=yard(hen,72-12*drift,35-3.48*drift),goal=yard(hen,-36-12*drift,2);
  eye.y=aspect<.86?34:37;
  goal.y=-23;
  return {eye,goal};
}
export function scenicView(p,enable){
  if(enable){
    if(p.scenic||p.paused||p.transfer||p.chat||p.meal||p.cast||p.trip||p.mode!=='foot')return;
    p.scenic={view:p.view,pitch:p.pitch};
    p.view=true;
    p.pitch=.073;
  }else if(p.scenic){
    Object.assign(p,p.scenic);
    p.scenic=null;
    p.aerial=false;
    p.photoView=false;
    p.flightStart=undefined;
    p.overview=false;
    p.flightSite=undefined;
    p.cameraArm=undefined;
  }
}
export function coastView(p,id,land){
  if(id==='khoi-hanh-mui-ngoc'){
    pierStart(p,'ben-mui-ngoc');
    // Start just inside the rail, with the ticket desk to the left.
    Object.assign(p,berth(muiNgoc,.14,-5.58),{boarding:true,view:false,pitch:.075});
    return;
  }
  if(id==='di-bo-van-gia'){
    pierStart(p,'ke-van-gia');
    return;
  }
  if(pierStart(p,id)){
    scenicView(p,true);
    p.pitch=.119;
    if(id==='mat-bang-mui-ngoc')startFlight(p,false,'plan');
    else if(id==='nguoi-van-gia')startFlight(p,false,'people');
    else if(id==='toan-canh-van-gia')startFlight(p,false,'quay');
    else if(id.startsWith('flycam-')||id.startsWith('anh-'))startFlight(p,id.startsWith('anh-'));
    return;
  }
  if(['flycam-dau-dong','bo-cat-dau-dong','flycam-hai-dang','san-hai-dang'].includes(id)){
    const station=id.endsWith('hai-dang');
    const s=station?lighthouse:dong;
    const q=station?{x:terrace.x-15.1,z:terrace.z+16.3}:yard(dong,-45,land.dongShore(-45)-7.6);
    const target=station?{x:terrace.x,z:terrace.z+9}:yard(dong,21,16);
    const yaw=Math.atan2(target.x-q.x,target.z-q.z);
    Object.assign(p.bike,{x:s.stop.x,z:s.stop.z,yaw:s.yaw});
    Object.assign(p,q,{mode:'foot',yaw,facing:yaw,target:port,line:route(s.stop,port)});
    scenicView(p,true);
    p.pitch=station?-.35:.066;
    if(id.startsWith('flycam-'))startFlight(p);
    return;
  }
  if(id==='choi-luoi'){
    const hut=land.sheds?.at(-1);
    if(!hut)return;
    const q=yard(hut,-6.5,5.37);
    const yaw=Math.atan2(hut.x-q.x,hut.z-q.z)+.09;
    Object.assign(p.bike,{x:hen.stop.x,z:hen.stop.z,yaw:hen.yaw});
    Object.assign(p,q,{mode:'foot',yaw,facing:yaw,target:port,line:route(hen.stop,port)});
    scenicView(p,true);
    p.pitch=-.135;
    return;
  }
  if(id==='duong-phi-lao'){
    const q=pose(end-94);
    Object.assign(p.bike,pose(end-100));
    Object.assign(p,q,{mode:'foot',facing:q.yaw,target:port,line:route(hen.stop,port)});
    scenicView(p,true);
    return;
  }
  if(id==='ngam-ben-hen'||id==='bo-cat-ben-hen'||id==='flycam-ben-hen'){
    const dune=id!=='ngam-ben-hen';
    const west=dune||p.clock.hour>=12;
    const u=dune?22:west?17:-14;
    const point=yard(hen,u,dune?-2.12:profile(land,hen,u,p.clock.tide+.46));
    const yaw=hen.yaw+(west?-1:1)*(Math.PI/2-(dune?.49:.22));
    Object.assign(p.bike,{x:hen.stop.x,z:hen.stop.z,yaw:hen.yaw});
    Object.assign(p,point,{mode:'foot',yaw,facing:yaw,suit:true,target:port,line:route(hen.stop,port)});
    scenicView(p,true);
    if(dune)p.pitch=.14;
    if(id==='flycam-ben-hen')startFlight(p);
    return;
  }
  if(id==='boi-ben-hen'){
    const q=yard(hen,-1,profile(land,hen,-1,p.clock.tide-2.16));
    const yaw=hen.yaw+Math.PI*.79;
    Object.assign(p.bike,{x:hen.stop.x,z:hen.stop.z,yaw:hen.yaw});
    Object.assign(p,q,{mode:'swim',yaw,facing:yaw,suit:true,target:port,line:route(hen.stop,port),pitch:.065});
    return;
  }
  const sand=id==='cat-uot';
  const s=sand||id==='lang-chai'?hen:id==='ghenh-da'?dong:null;
  if(s){
    const start=sand?yard(hen,-5,profile(land,hen,-5,p.clock.tide+.52)):id==='lang-chai'?yard(hen,5.6,1.3):yard(dong,-53,land.dongShore(-53)-5);
    const look=sand?yard(hen,10,profile(land,hen,10,p.clock.tide-.9)):id==='lang-chai'?land.racks.find(o=>o.shore===hen):yard(dong,-55,land.dongShore(-55)+6);
    if(!look)return;
    const yaw=Math.atan2(look.x-start.x,look.z-start.z);
    Object.assign(p.bike,{x:s.stop.x,z:s.stop.z,yaw:s.yaw});
    p.line=route(s.stop,port);
    Object.assign(p,start,{mode:'foot',yaw,facing:yaw,suit:sand,target:port});
  }
  if(id==='doi-hai-dang'||id==='hai-dang'){
    const t=land.tower;
    const point=id==='hai-dang'?lighthouse.stop:{x:t.x-31,z:t.z+8};
    const yaw=Math.atan2(t.x-point.x,t.z-point.z)+(id==='doi-hai-dang'?.19:0);
    p.line=route(lighthouse.stop,port);
    Object.assign(p.bike,{x:lighthouse.stop.x,z:lighthouse.stop.z,yaw});
    Object.assign(p,{x:point.x,z:point.z,mode:id==='hai-dang'?'bike':'foot',yaw,facing:yaw,pitch:-.235,target:port});
  }
}
