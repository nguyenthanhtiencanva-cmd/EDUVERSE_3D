import {readers} from './harborTrip.js';
import {portFixtures} from './harbors.js';
import {coastalLots,coastalTrees,lighthouse} from './coastLife.js';
import {dongApron,keeper,courtTrees} from './eastCoast.js';
import {apron} from './henRelief.js';
import {placeRoadside} from './benHen.js';
import {beaches,dist,scale,sites,roads,port,terrace} from './island.js';
import {market,cafe,nightMarket,stalls} from './islandLife.js';
import {fitHome} from './household.js';
import houses from '../../education/island-houses.json' with {type:'json'};
import trees from '../../education/island-trees.json' with {type:'json'};

export const span=64;
export const cell=v=>Math.floor(v/span);
const code=(x,z)=>cell(x)+cell(z)*256;
function next(p,yaw,d){
  return {x:p.x+d*Math.sin(yaw),z:p.z+d*Math.cos(yaw)};
}
export function populate(land){
  const chunks=new Map(),quays=stalls();
  quays.push(...portFixtures(port,land),...readers);
  land.nearby=p=>{
    const id=code(p.x,p.z),result=[];
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const list=chunks.get(id+i+j*256);
      if(list)for(const o of list)if(Math.abs(o.x-p.x)<14&&Math.abs(o.z-p.z)<14)result.push(o);
    }
    for(const o of quays)if(Math.abs(o.x-p.x)<14&&Math.abs(o.z-p.z)<14)result.push(o);
    return result;
  };
  function add(type,x,z,size,yaw,radius){
    const h=land.height(x,z);
    if((type==='tree'||type==='palm')&&dist({x,z},nightMarket)<8.7)return;
    const b=beaches[1];
    if((type==='tree'||type==='palm'||type.startsWith('house'))&&dist({x,z},b)<178){
      const u=(x-b.x)*Math.cos(b.yaw)-(z-b.z)*Math.sin(b.yaw);
      const v=(x-b.x)*Math.sin(b.yaw)+(z-b.z)*Math.cos(b.yaw);
      if(u> -168&&u<92&&v>land.henShore(u)-apron(u)-radius&&v<45)return;
    }
    if(type==='tree'||type==='palm'||type==='shade'||type.startsWith('house')){
      const s=beaches[0];
      if(dist({x,z},s)<182){
        const u=(x-s.x)*Math.cos(s.yaw)-(z-s.z)*Math.sin(s.yaw);
        const v=(x-s.x)*Math.sin(s.yaw)+(z-s.z)*Math.cos(s.yaw);
        if(u>-110&&u<153&&v>land.dongShore(u)-(u< -52?9:dongApron(u))-radius)return;
      }
    }
    if(type==='tree'&&(dist({x,z},market)<4.5||dist({x,z},cafe)<4.5))return;
    if(h<(type==='granite'?-.88:.82)||land.road(x,z)<radius+3.85)return;
    const house=type.startsWith('house');
    // Chừa lối từ bãi đỗ qua cát tới mép nước, kể cả nhánh đi về ca nô.
    for(const b of sites){
      if(b.kind!=='beach'&&b.kind!=='temple')continue;
      const u=(x-b.x)*Math.cos(b.yaw)-(z-b.z)*Math.sin(b.yaw);
      const v=(x-b.x)*Math.sin(b.yaw)+(z-b.z)*Math.cos(b.yaw);
      // Chừa chỗ đi bộ đến điểm dừng, không đắp mặt đường.
      const dx=b.stop.x-b.x,dz=b.stop.z-b.z;
      const k=Math.max(0,Math.min(1,((x-b.x)*dx+(z-b.z)*dz)/(dx*dx+dz*dz)));
      if(Math.hypot(x-b.x-k*dx,z-b.z-k*dz)<radius+1.6)return;
      if(b.kind==='beach'&&v>-25-radius&&v<20+radius&&Math.abs(u)<4+radius)return;
    }
    const obj={type,x,z,h,size,yaw,radius};
    if(house){
      obj.width=size*7.52;obj.length=size*7.01;
      // Loại những nền nhà tràn xuống nước hoặc vắt qua sườn dốc.
      for(const i of [-1,1])for(const j of [-1,1]){
        const corner=next(next(obj,yaw,i*size*3.5),yaw+Math.PI/2,j*size*3.7);
        const y=land.height(corner.x,corner.z);
        if(y<.68||Math.abs(y-h)>1.24||land.road(corner.x,corner.z)<3.65)return;
      }
    }
    if(land.nearby(obj).some(o=>o.type!=='stall'&&dist(obj,o)<o.radius+radius+(house?1:.64)))return;
    if(type==='shade'){obj.width=2.24;obj.length=2.36;}
    const k=code(x,z);
    if(!chunks.has(k))chunks.set(k,[]);
    chunks.get(k).push(obj);
    return obj;
  }
  land.tower=add('tower',terrace.x,terrace.z,.84,0,3.91);
  if(!land.tower)throw Error('Kiểm tra lại mặt bằng chân tháp');
  // Front of the house faces west. The stairs are open between the two balustrades.
  const t=terrace;
  function obstacle(type,u,v,width,length){
    quays.push({type,x:t.x-v,z:t.z+u,yaw:-Math.PI/2,width,length,radius:Math.hypot(width,length)/2});
  }
  obstacle('keeper',keeper.centre,(keeper.back+keeper.front)/2,2*keeper.half,keeper.front-keeper.back);
  for(const [u] of courtTrees)obstacle('planter',u,3.9,.97,.86);
  obstacle('annex',keeper.right+1.68,3.24,2.56,4.1);
  obstacle('doorSteps',keeper.centre,2.34,3.12,1.36);
  obstacle('passage',(3.5+keeper.left)/2,-.54,keeper.left-3.5,2.85);
  for(const sign of [-1,1]){
    obstacle('stairRail',t.offset+sign*(t.width/2-.05),keeper.deck+t.steps*t.run/2,.12,t.steps*t.run);
    const end=sign<0?1:keeper.right+.58;
    const start=t.offset+sign*t.width/2;
    obstacle('yardRail',(end+start)/2,keeper.deck-.09,Math.abs(end-start),.14);
  }
  coastalLots(land,add);
  for(const s of sites){
    if(s.kind==='beach'||s===lighthouse)continue;

    for(let i=0;i<36;i++){
      const a=(i%12)*Math.PI/6;
      const q=next(s,a,13+Math.floor(i/12)*4);
      if(add('house0',q.x,q.z,1.18,a+Math.PI,6.1))break;
    }
  }
  function garden(h){
    if(!h)return;
    for(const sign of [-1,1]){
      const side=next(h,h.yaw+Math.PI/2,sign*(h.radius+1.73));
      add(sign===1?'banana':'bamboo',side.x,side.z,1+.19*Math.sin(h.x),h.yaw,.67);
    }
  }
  land.sheds=[];
  for(const u of [-53,40]){
    const s=beaches[1],v=land.henShore(u)-apron(u)-1.35;
    const q=next(next(s,s.yaw+Math.PI/2,u),s.yaw,v);
    const shed=add('netShed',q.x,q.z,1,s.yaw+.11*Math.sin(u),2.15);
    if(shed)land.sheds.push(Object.assign(shed,{width:3.85,length:2.75}));
  }
  placeRoadside(land,add);
  for(const [x,z,,a,t,k] of houses.houses){
    const size=.79+k*.67;
    const p={x:x*scale,z:z*scale};
    // Hướng hiên về đường gần nhất.
    let best=Infinity,yaw=a;
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,q=next(p,angle,9);
      const d=land.road(q.x,q.z);
      if(d<best){best=d;yaw=angle;}
    }
    for(const extra of [0,3,6,9,12,15]){
      const lot=next(p,yaw,-extra);
      const home=add('house'+t%3,lot.x,lot.z,size,yaw,5.08*size);
      if(home){garden(home);break;}
    }
  }
  coastalTrees(land,add,quays);
  for(const s of beaches){
    for(let i=-6;i<=6;i++){
      if(!i)continue;
      const p=next(next(s,s.yaw+Math.PI/2,i*10),s.yaw,-10+5*Math.sin(i*44));
      if(s===beaches[1])continue;
      add('palm',p.x,p.z,.85+.19*Math.sin(i*71),0,.45);
      if(i%2===0){
        const q=next(p,s.yaw,7);
        add('shade',q.x,q.z,1,i,1.26);
      }
    }
  }
  for(const path of roads)if(path.kind==='main')for(let i=4;i<path.length;i+=6){
    const p=path[i];
    if(p.h>4.3)continue;
    const a=Math.atan2(p.x-path[i-1].x,p.z-path[i-1].z)+(i%4?1:-1)*Math.PI/2;
    const q=next(p,a,7.6);
    add('palm',q.x,q.z,.9+.18*Math.cos(i),0,.42);
    if(i%4===0){
      const r=next(p,a,11.3);
      add('banana',r.x,r.z,.81,a,.57);
    }
  }
  for(const [x,z,,k] of trees.trees)add('tree',x*scale,z*scale,k,x,.33*k);
  land.homes=[];
  for(const group of chunks.values())for(const h of group)
    if(h.type.startsWith('house')&&fitHome(h,land,land.homes.length))land.homes.push(h);
  return chunks;
}
