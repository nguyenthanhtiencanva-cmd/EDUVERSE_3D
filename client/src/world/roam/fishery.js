import {fleet} from './coastLife.js';
import {beaches,bounds,dist} from './island.js';
import {yard} from './household.js';

const coast={...beaches[1],size:1};
export const pier=yard(coast,-7.62,-1.34);
export const berth=yard(coast,-14,24);
const angle=coast.yaw-.24;
export function boatAt(progress,turn=0){
  const d=progress*122;
  return {x:berth.x+Math.sin(angle)*d,z:berth.z+Math.cos(angle)*d,
    yaw:angle+Math.PI*turn,bank:0,size:1};
}
export const mooring={...boatAt(0),width:3.79,length:10.4};
export function canBoard(p){
  return p.mode==='foot'&&!p.trip&&!p.cast&&!p.meal&&!p.chat&&!p.transfer&&!p.haul.waiting&&dist(p,pier)<3.45;
}
const ledger='vinh-thuc-fishery-v1';
export function ledgerAt(p){
  let data;
  try{data=JSON.parse((p.storage||globalThis.localStorage).getItem(ledger));}catch{}
  return {waiting:data?.waiting===true,done:Number.isSafeInteger(data?.done)&&data.done>0?data.done:0};
}
function remember(p){
  try{(p.storage||globalThis.localStorage).setItem(ledger,JSON.stringify(p.haul));}
  catch{p.noSave=true;}
}
export function handIn(p){
  if(!p.haul.waiting||p.chat?.who.role!=='vendor')return false;
  p.haul.waiting=false;p.tracking=null;
  p.haul.done++;
  p.book.shells+=24;
  remember(p);
  return true;
}
function phase(t,name){t.phase=name;t.age=0;}
export function atGreen(t){
  return Math.abs(Math.cos(t.age*Math.PI/1.55))<.61;
}
export function castOff(p,manual=false){
  if(!canBoard(p)||p.paused)return;
  p.trip={manual,velocity:0,goal:boatAt(1),phase:'out',age:0,at:0,turn:0,pulls:0,net:0,vessel:boatAt(0),speed:0,origin:{x:p.x,z:p.z,yaw:p.yaw}};
  p.speed=0;p.fast=false;p.noticeUntil=0;
  Object.assign(p,berth,{yaw:angle,facing:angle});
}
export function crewAction(p,code){
  const t=p.trip;
  if(!t)return;
  if(t.manual&&code==='Escape'){
    if(t.phase==='loaded')t.caught=true;
    dock(p,t);return;
  }
  if(t.manual&&code==='KeyN'&&t.phase==='loaded'){
    t.caught=true;t.goal=berth;t.homeYaw=t.vessel.yaw;
    const a=Math.atan2(berth.x-p.x,berth.z-p.z)-t.homeYaw;
    t.arc=Math.atan2(Math.sin(a),Math.cos(a));
    phase(t,'turn');return;
  }
  if(code==='Escape'||code==='KeyN'&&t.phase==='loaded'){
    if(t.phase==='return')return;
    t.caught=t.phase==='loaded';t.from=t.at;phase(t,'return');return;
  }
  if(code!=='KeyK')return;
  if(t.phase==='ready')phase(t,'soak');
  else if(t.phase==='haul'){
    if(t.cool>0)return;
    t.cool=.52;
    if(!atGreen(t)){
      t.slack=true;t.pulls=Math.max(0,t.pulls-1);
    }else{
      t.slack=false;
      if(++t.pulls===4)phase(t,'sort');
    }
  }else if(t.phase==='sort')phase(t,'loaded');
}
const smooth=x=>x*x*(3-2*x);
function dock(p,t){
  if(t.caught){p.haul.waiting=true;remember(p);}
  Object.assign(p,t.origin,{trip:null,facing:t.origin.yaw,speed:0});
  p.notice=t.caught?'Đã cập bờ · Giao cá cho chị Mận':'Đã về bãi Bến Hèn';
  p.noticeUntil=p.seconds+4;
}
function navigable(v,p,land){
  if(!land||fleet.some(o=>dist(o,v)<9.65)||p.boats.some(o=>dist(o,v)<8))return false;
  for(const u of [-1.93,1.93])for(const z of [-5,0,5.55]){
    const q=yard(v,u,z);
    if(q.x<bounds[0]||q.x>bounds[2]||q.z<bounds[1]||q.z>bounds[3]||land.height(q.x,q.z)>-1.48)return false;
  }
  return true;
}
function helm(p,t,land,keys,dt){
  const v=t.vessel;
  if(t.phase==='turn'){
    v.yaw=t.homeYaw+t.arc*smooth(Math.min(1,t.age/3));
    if(t.age>=3)phase(t,'return');
    return;
  }
  if(t.phase!=='out'&&t.phase!=='return')return;
  const gas=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  const steer=Number(keys.has('KeyA'))-Number(keys.has('KeyD'));
  const brake=keys.has('Space');
  const near=dist(t.goal,v);
  const limit=Math.min(11,2.2+Math.max(0,near-9)*.46);
  const desired=brake?0:gas>0?limit:gas*3.3;
  t.velocity+=(desired-t.velocity)*(1-Math.exp(-dt*(brake?4:gas?.89:.54)));
  const yaw=v.yaw+steer*(.35+.49*Math.min(1,t.speed/6))*dt*(t.velocity<-.15?-1:1);
  const next={...v,yaw,...yard({...v,yaw},0,t.velocity*dt)};
  if(navigable(next,p,land))Object.assign(v,next);
  else{t.blockedUntil=p.seconds+1.5;t.velocity=0;}
  v.bank+=(steer*t.velocity*.009-v.bank)*(1-Math.exp(-3*dt));
  t.speed=Math.abs(t.velocity);
  t.at=dist(v,berth)/122;
  if(dist(v,t.goal)<9){
    t.velocity=t.speed=v.bank=0;
    if(t.phase==='return')dock(p,t);
    else phase(t,'ready');
  }
}
export function sail(p,dt,land,keys){
  const t=p.trip;
  t.age+=dt;
  const a=t.age,prev=t.at;
  t.cool=Math.max(0,(t.cool||0)-dt);
  if(t.manual){
    helm(p,t,land,keys,dt);
    if(!p.trip)return;
    if(t.phase==='soak'&&a>=3.5)phase(t,'haul');
  }else if(t.phase==='out'){
    t.at=smooth(Math.min(1,a/13));
    if(t.at===1)phase(t,'ready');
  }else if(t.phase==='soak'&&a>=3.5)phase(t,'haul');
  else if(t.phase==='return'){
    t.turn=smooth(Math.min(1,a/2.5));
    const f=Math.max(0,Math.min(1,(a-2.5)/(t.from*11+.1)));
    t.at=t.from*(1-smooth(f));
    if(f===1){
      dock(p,t);return;
    }
  }
  if(!t.manual)t.speed=Math.abs(t.at-prev)*122/dt;
  const target=t.phase==='soak'?1:t.phase==='haul'?1-.21*t.pulls:0;
  t.net+=(target-t.net)*(1-Math.exp(-dt*3.6));
  if(!t.manual)t.vessel=boatAt(t.at,t.turn);
  const {x,z,yaw}=t.vessel;
  Object.assign(p,{x,z,yaw,facing:yaw});
  if(t.speed>1&&p.seconds-(t.wake||0)>.12){
    t.wake=p.seconds;
    p.wakes.push({...yard(t.vessel,0,-4.95),time:p.seconds,strength:Math.min(1.5,t.speed/9)});
    if(p.wakes.length>24)p.wakes.shift();
  }
}
export const stageLabel={
  turn:'Đang quay mũi tàu',out:'Theo tàu đến ngư trường',ready:'Đến ngư trường',soak:'Chờ cá vào lưới',
  haul:'Kéo khi phao xanh',sort:'Thả cá nhỏ về biển',loaded:'Đã ướp đá mẻ cá',return:'Quay về Bến Hèn'
};
