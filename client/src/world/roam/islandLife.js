import {beaches,closest,destinations,dist} from './island.js';
import {castOff,ledgerAt,sail,handIn} from './fishery.js';
import {muiNgoc} from './harbors.js';
import {entrance,departure,landing} from './harborTrip.js';
import {local,routine,yard} from './household.js';

const shore={...beaches[1],size:1};
function stand(u,role,name,title){
  const base={...yard(shore,u,-14.65),yaw:shore.yaw,size:1};
  return {...base,role,name,title,voice:role==='chef'?'NM2':'NF',spot:yard(base,0,2.24)};
}
export const market=stand(-7.62,'vendor','Chị Mận','Chợ Bến Hèn');
export const cafe=stand(-14.7,'chef','Chú Hòa','Bếp Sóng');
export const nightMarket=stand(-25.32,'night','Chị Ngọc','Chợ đêm Bến Hèn');
export const nightOpen=p=>p.clock.hour>=18&&p.clock.hour<23;
export const fishingSpots=beaches.map(b=>({...yard({...b,size:1},-7.62,-1.34),yaw:b.yaw,site:b}));
const tower=destinations.find(s=>s.kind==='lighthouse');
export const tour=[
  {id:'meet',name:'Gặp chị Mận ở chợ',hint:'market',to:market.spot,site:beaches[1]},
  {id:'catch',name:'Câu cá bên bãi',hint:'fish',to:fishingSpots[1],site:beaches[1]},
  {id:'sell',name:'Bán một con cá',hint:'trade',to:market.spot,site:beaches[1]},
  {id:'meal',name:'Dùng bữa ở Bếp Sóng',hint:'food',to:cafe.spot,site:beaches[1]},
  {id:'sand',name:'Đi bộ trên Bãi Đầu Đông',hint:'beach',to:beaches[0],site:beaches[0]},
  {id:'light',name:'Xuống xe ở hải đăng',hint:'tower',to:tower.stop,site:tower},
];
export const nextStop=p=>tour.find(s=>!p.book.stamps.includes(s.id));
// Đi từ hai quầy ra bãi đỗ qua lối trống bên hông chợ.
const aisle={...yard(market,3.96,2.84),label:'Ra lối bên chợ'};
export function footGuide(p,task){
  if(dist(p,muiNgoc)<95){
    if(task&&departure(p))return {...landing(muiNgoc),instruction:'Ca nô hoặc phà về đảo'};
    return {...(dist(p,landing(muiNgoc))<6?landing(muiNgoc):entrance(muiNgoc)),label:'Cầu tàu về đảo'};
  }
  const {u,v}=local(market,p);
  const here=u>-25&&u<3.45&&v>1.39&&v<5.4;
  const park=dist(p.bike,beaches[1].stop)<4;
  if(task&&!(dist(p,task.to)>100&&dist(p,p.bike)<100)){
    if((task.id==='night'||task.id==='meet'||task.id==='sell'||task.id==='meal')&&u>3.45&&u<11&&v<2&&v>-8)return aisle;
    return task.to;
  }
  if(park&&here)return aisle;
  return {...p.bike,label:dist(p,p.bike)<3.3?'Lên xe · F':'Nhìn về xe'};
}
export const storageKey='vinh-thuc-logbook-v1';
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e7?n:0;
export function readBook(storage){
  let data;
  try{data=JSON.parse((storage||globalThis.localStorage).getItem(storageKey));}catch{}
  return {shells:data?count(data.shells):8,fish:count(data?.fish),shrimp:count(data?.shrimp),
    stamps:tour.filter(t=>Array.isArray(data?.stamps)&&data.stamps.includes(t.id)).map(t=>t.id)};
}
function save(p){
  try{(p.storage||globalThis.localStorage).setItem(storageKey,JSON.stringify(p.book));}
  catch{p.noSave=true;}
}
function note(p,text){p.notice=text;p.noticeUntil=p.seconds+3.25;}
export function stamp(p,id){
  const b=p.book;
  if(b.stamps.includes(id))return;
  if(p.tracking===id)p.tracking=null;
  b.stamps.push(id);
  if(b.stamps.length===tour.length){
    b.shells+=30;
    note(p,'Đủ 6 dấu · Thưởng 30 vỏ sò');
  }else note(p,'Đã ghi dấu · '+tour.find(t=>t.id===id).name);
  save(p);
}
export function startLife(p,start){
  p.book=readBook(p.storage);
  p.doors=new Map();
  p.haul=ledgerAt(p);
  const manual=start==='lai-tau',launch=manual||start==='nghe-ca';
  if(start==='ran-ca'){
    Object.assign(p.bike,{x:beaches[1].stop.x,z:beaches[1].stop.z,yaw:shore.yaw});
    Object.assign(p,yard(shore,-6,56),{mode:'swim',dive:true,immersion:3.7,suit:true,view:true,yaw:shore.yaw,facing:shore.yaw,pitch:.08});
  }
  if(launch)start=p.haul.waiting?'cho-ca':'cau-ca';
  const npc=start==='cho-dem'?nightMarket:start==='cho-ca'?market:start==='quan-an'?cafe:null;
  if(npc||start==='cau-ca'){
    Object.assign(p.bike,{x:beaches[1].stop.x,z:beaches[1].stop.z,yaw:shore.yaw});
    const yaw=npc?shore.yaw+Math.PI:shore.yaw;
    const {x,z}=npc?yard(npc,0,npc===nightMarket?4.02:3.08):fishingSpots[1];
    Object.assign(p,{mode:'foot',suit:false,x,z,yaw,facing:yaw,pitch:npc?.046:.12});
    if(launch&&!p.haul.waiting)castOff(p,manual);
  }
}
export function stalls(){
  const walls=[{...nightMarket,width:14.82,length:2.96,type:'stall'}];
  for(const d of [-1,1])walls.push({...yard(nightMarket,d*7.33,3.5),radius:.07,type:'stall'});
  for(const h of [market,cafe]){
    const add=(x,z,width,length)=>walls.push({...yard(h,x,z),yaw:h.yaw,width,length,type:'stall'});
    add(0,0,5.6,2.92);
    for(const d of [-1,1])add(d*2.72,1.6,.22,.22);
    if(h===cafe)for(const d of [-1,1])add(d*2.02,4.54,1.78,1.49);
  }
  return walls;
}
export function doorNear(room){
  return room&&Math.abs(room.u)<1.59&&Math.abs(room.v-2.16)<2.44;
}
export function toggleDoor(p){
  const room=p.room;
  if(!doorNear(room))return;
  const {h,u,v}=room;
  const leaf=p.doors.get(h)??{open:1,closed:false};
  if(!leaf.closed&&Math.abs(u)<1.23&&Math.abs(v-2.26)<.56){
    note(p,'Lùi khỏi ngưỡng để đóng cửa');return;
  }
  leaf.closed=!leaf.closed;
  p.doors.set(h,leaf);
}
export function doorPanels(h,open){
  return [-1,1].map(side=>({...yard(h,side*(.46+.91*open),2.283),yaw:h.yaw,width:.918*h.size,length:.098*h.size}));
}
function updateDoors(p,dt){
  for(const [h,d] of p.doors){
    const {u,v}=local(h,routine(h,p.clock.hour));
    const passing=Math.abs(u)<1.08&&Math.abs(v-2.28)<1.19;
    const q=local(h,p);
    const clear=Math.abs(q.u)>1.28||Math.abs(q.v-2.28)>.52;
    if(passing||!d.closed)d.open=Math.min(1,d.open+dt*(p.fast?36:2.45));
    else if(clear)d.open=Math.max(0,d.open-dt*1.93);
    if(!d.closed&&d.open===1)p.doors.delete(h);
  }
}
export const familyName=h=>['Cô Mai','Chú Hải','Cô Hương','Bác Bình','Chị Lan','Anh Lâm'][h.family%6];
export function nearbySpeaker(p){
  if(p.mode!=='foot'||p.transfer||p.cast||p.meal||p.trip)return null;
  for(const h of nightOpen(p)?[market,cafe,nightMarket]:[market,cafe]){
    const {u,v}=local(h,p);
    if(Math.abs(u)<2.82&&v>1.4&&v<4.2)return h;
  }
  if(!p.room)return null;
  const {h,inside}=p.room,s=routine(h,p.clock.hour);
  if(s.resting||dist(p,s)>3.15||inside!==(local(h,s).v<2.19))return null;
  if(h.parts.some(o=>{
    const q=local({...o,size:1},p),r=local({...o,size:1},s);
    return [0.25,.5,.75].some(t=>Math.abs(q.u+(r.u-q.u)*t)<o.width/2&&Math.abs(q.v+(r.v-q.v)*t)<o.length/2);
  }))return null;
  return {...s,role:'home',name:familyName(h),title:'Nhà ven biển',voice:h.family%2?'NM2':'NF'};
}
export function trade(p,action){
  const role=p.chat?.who.role,b=p.book;
  if(action==='deliver'&&handIn(p)){save(p);return 'delivered';}
  if(role==='night'){
    if(!nightOpen(p))return 'closed';
    if(action==='sell'){
      if(!b.fish)return 'empty';
      b.fish--;b.shells+=15;stamp(p,'sell');save(p);return 'nightSale';
    }
    if(action==='squid'){
      if(b.shells<8)return 'poor';
      b.shells-=8;save(p);return 'nightMeal';
    }
  }
  if(role==='vendor'){
    if(action==='sell'){
      if(!b.fish)return 'empty';
      b.fish--;b.shells+=12;stamp(p,'sell');save(p);return 'sold';
    }
    if(action==='buy'){
      if(b.shells<6)return 'poor';
      b.shells-=6;b.shrimp++;save(p);return 'shrimp';
    }
  }
  if(role==='chef'&&(action==='porridge'||action==='grill')){
    if(action==='porridge'){
      if(b.shells<8)return 'poor';
      b.shells-=8;
    }else{
      if(!b.shrimp)return 'trade';
      b.shrimp--;
    }
    stamp(p,'meal');save(p);return 'meal';
  }
  return 'unknown';
}
export function spotAt(p){
  if(p.mode!=='foot'||p.transfer||p.chat||p.meal||p.trip)return null;
  const spot=closest(p,fishingSpots);
  return dist(p,spot)<3.45?spot:null;
}
export function castLine(p,rng=Math.random){
  if(p.paused||p.transfer||p.chat)return;
  if(!p.cast){
    const spot=spotAt(p);
    if(!spot)return;
    p.speed=0;p.yaw=p.facing=spot.yaw;
    p.cast={age:0,bite:2.4+2*rng(),phase:'wait',pulls:0,last:-1,
      species:['Cá bạc má','Cá đục','Cá tráp'][Math.floor(rng()*3)]};
    return;
  }
  const c=p.cast;
  if(c.phase==='wait'){p.cast=null;note(p,'Giật sớm quá · Thử lại nhé');return;}
  if(c.phase==='bite'){c.phase='reel';c.limit=c.age+5;c.last=c.age;return;}
  if(c.age-c.last<.31)return;
  c.last=c.age;
  if(++c.pulls===3){
    p.cast=null;p.book.fish++;stamp(p,'catch');save(p);
    note(p,c.species+' · Giỏ có '+p.book.fish+' con');
  }
}
export function bobber(p){
  const c=p.cast;
  const left=Math.max(0,c.age-c.last);
  const distance=22-3.18*(c.pulls-(c.pulls?Math.exp(-10*left):0));
  const side=c.phase==='reel'?.63*Math.sin(7*p.seconds):.18*Math.sin(2*p.seconds);
  const t=Math.min(1,c.age/.81),forward=distance*t*t*(3-2*t);
  return {x:p.x+forward*Math.sin(p.yaw)+side*Math.cos(p.yaw),
    z:p.z+forward*Math.cos(p.yaw)-side*Math.sin(p.yaw)};
}
export function sitDown(p,dish){
  if(p.chat?.who!==cafe||p.meal)return;
  p.meal={age:0,dish};
  p.chat=null;p.speed=0;
}
export function stepLife(p,dt,land,keys){
  if(!p.book)return false;
  if(p.trip){sail(p,dt,land,keys);return true;}
  if(p.meal){
    p.meal.age+=dt;
    if(p.meal.age>=7.3)p.meal=null;
    return true;
  }
  if(p.doors.size)updateDoors(p,dt);
  if(p.mode==='foot'&&!p.transfer){
    if(p.tracking&&p.book.stamps.includes(p.tracking)){
      const goal=tour.find(t=>t.id===p.tracking);
      if(goal&&dist(p,goal.to)<2)p.tracking=null;
    }
    if(dist(p,beaches[0])<14)stamp(p,'sand');
    if(dist(p,tower.stop)<16)stamp(p,'light');
  }
  const c=p.cast;
  if(!c)return false;
  c.age+=dt;
  if(c.phase==='wait'&&c.age>=c.bite){c.phase='bite';c.limit=c.age+1.85;}
  if(c.age>=.81&&(!c.splash||c.phase!=='wait'&&c.age-c.splash>.32)){
    c.splash=c.age;
    p.wakes.push({...bobber(p),time:p.seconds,strength:c.phase==='wait'?.15:.33});
    if(p.wakes.length>24)p.wakes.shift();
  }
  if(c.age>c.limit){p.cast=null;note(p,'Cá tuột mất · Thả câu lại nhé');}
  return true;
}
