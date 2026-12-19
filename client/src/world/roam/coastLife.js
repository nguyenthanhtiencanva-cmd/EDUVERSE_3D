import {sites,beaches,dist,closest,port,route} from './island.js';
import {pose,end} from './benHen.js';
import {yard} from './household.js';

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
  let a=-14,b=27;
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
      const v=(east?-24:-20)+.13*u;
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
export function coastalTrees(land,add){
  for(let i=-18;i<19;i++)for(let j=0;j<3;j++){
    const u=i*4.1+1.25*j+Math.sin(i*72),v=-13-j*4.4+.25*u+1.37*Math.cos(17*i+j);
    const q=yard(dong,u,v);
    if(Math.abs(u)<6||land.nearby(q).some(o=>dist(o,q)<(o.radius??1)+2.27))continue;
    add('casuarina',q.x,q.z,.75+.24*Math.cos(i*7+j),i*7.66+j,.21);
  }
  // Đặt các khối đá trên bờ cao, tránh luồng tàu.
  for(const s of [dong,{...lighthouse,yaw:1.05,size:1}]){
    for(let i=-34;i<=34;i++){
      if((s===dong&&i>-8&&i<10)||Math.sin(i*.69)<-.68)continue;
      const u=i*1.82+Math.sin(i*3);
      const v=profile(land,s,u,.91)+1.5*Math.sin(i*23)-2.6*Math.cos(i*.66);
      for(let j=0;j<3;j++){
        const q=yard(s,u+j*1.3*Math.cos(i*17),v+j*1.97*Math.sin(i*7+j));
        const size=(1.32+.84*Math.sin(i*17+j))/(1+j*.82);
        // Chừa đường bơi chéo từ ngoài khơi về bãi đỗ Đầu Đông ở cả hai kỳ triều.
        if(s===dong){
          const a=yard(s,0,35),b=s.stop;
          const cross=(q.x-a.x)*(b.z-a.z)-(q.z-a.z)*(b.x-a.x);
          if(Math.abs(cross)<dist(a,b)*(size+3.3))continue;
        }
        add('granite',q.x,q.z,size,2.31*i+j,.76*size);
      }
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
export function startFlight(p){
  if(!p.scenic||dist(p,hen)>=97)return;
  p.flightStart=p.seconds;
  p.aerial=true;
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
    p.flightStart=undefined;
    p.cameraArm=undefined;
  }
}
export function coastView(p,id,land){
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
    const start=sand?yard(hen,-5,profile(land,hen,-5,p.clock.tide+.52)):id==='lang-chai'?yard(hen,5.6,1.3):yard(dong,11,profile(land,dong,11,p.clock.tide+.46));
    const look=sand?yard(hen,10,profile(land,hen,10,p.clock.tide-.9)):id==='lang-chai'?land.racks.find(o=>o.shore===hen):yard(dong,27,8);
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
