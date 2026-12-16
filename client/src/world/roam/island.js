import {MathUtils} from 'three';
import {lonLatToWorld} from '../geo.js';
import places from '../../education/island-places.json' with {type:'json'};
import lines from '../../education/island-road-lines.json' with {type:'json'};
import meta from '../../../public/terrain/vinh-thuc.json' with {type:'json'};

const {lerp,clamp,smoothstep}=MathUtils;
export const scale=18; // 100 m trên bản đồ tương ứng 18 m trong thế giới chơi.
const project=(lon,lat)=>lonLatToWorld(lon,lat).map(v=>v*scale);
export const bounds=[-2250,-900,1600,1120];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const sites=places.map(p=>{
  const [x,z]=project(p.longitude,p.latitude);
  return {x,z,id:p.poiId.slice(7),name:p.shortName||p.name,kind:p.kind,
    yaw:p.kind==='beach'?(p.poiId.endsWith('hen')?12:59)*Math.PI/180:0};
});
export const beaches=sites.filter(s=>s.kind==='beach');
export const port=sites.find(s=>s.kind==='pier');
export const west={x:0,z:0,name:'Đường phía tây',kind:'road',id:'tay'};
const nodes=[],paths=[];
function connect(a,b){
  const d=dist(a,b);
  a.links.set(b,d);b.links.set(a,d);
}
export function closest(p,list=nodes){
  let best=Infinity,target;
  for(const n of list){
    const d=(n.x-p.x)**2+(n.z-p.z)**2;
    if(d<best){target=n;best=d;}
  }
  return target;
}
function path(points){
  for(let i=0;i<points.length;i++){
    const n=points[i];
    n.links=new Map();
    if(i)connect(points[i-1],n);
    nodes.push(n);
  }
  paths.push(points);
}
for(const line of lines.roads){
  path(line.map(([lon,lat,h])=>{
    const [x,z]=project(lon,lat);
    return {x,z,h:Math.max(1.28,h*.18)};
  }));
}
// Các đoạn OSM riêng có chung nút hoặc đầu mút nằm giữa hai đỉnh của đoạn khác.
for(const line of paths){
  for(const end of [line[0],line.at(-1)]){
    for(const other of paths){
      if(line===other)continue;
      const mate=closest(end,other);
      if(dist(end,mate)<5)connect(end,mate);
    }
  }
}
west.x=paths[1][0].x;west.z=paths[1][0].z;
export const destinations=[port,...beaches,...sites.filter(s=>!beaches.includes(s)&&s!==port),west];
const base=nodes.slice();
for(const site of destinations){
  const stop=site.kind==='beach'
    ?{x:site.x-19*Math.sin(site.yaw),z:site.z-19*Math.cos(site.yaw)}:site;
  const from=closest(stop,base);
  site.stop=from;
  if(dist(from,stop)<6)continue;
  // Lối vào điểm tham quan được dựng thêm cho trò chơi.
  const steps=Math.ceil(dist(from,stop)/4);
  const branch=Array.from({length:steps+1},(_,i)=>{
    const t=i/steps;
    return {x:lerp(from.x,stop.x,t),z:lerp(from.z,stop.z,t),
      h:lerp(from.h,site.kind==='beach'?2.45:from.h,t)};
  });
  path(branch);
  connect(from,branch[0]);
  site.stop=branch.at(-1);
}
export const roads=paths;
export function route(p,destination){
  const start=closest(p),goal=destination.stop,queue=new Set([start]);
  const cost=new Map([[start,0]]),previous=new Map();
  while(queue.size){
    let a;
    for(const n of queue)if(!a||cost.get(n)<cost.get(a))a=n;
    queue.delete(a);
    if(a===goal){
      const result=[];
      for(let i=a;i;i=previous.get(i))result.push(i);
      return result.reverse();
    }
    for(const [b,d] of a.links){
      const value=cost.get(a)+d;
      if(value>=(cost.get(b)??Infinity))continue;
      previous.set(b,a);cost.set(b,value);queue.add(b);
    }
  }
  return [];
}

const [ox,oz]=project(meta.west,meta.north);
const [ex,ez]=project(meta.east,meta.south);
export function terrain(data){
  const dem=new Float32Array(data);
  if(dem.length!==meta.width*meta.height)throw Error('Thiếu lưới cao độ Vĩnh Thực');
  const samples=new Map(),key=(x,z)=>x+z*8192;
  // Đắp nền một lần cho cả lưới vẽ và mô phỏng. Giữ cao độ tại các nút giao.
  for(const line of roads)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z;
    for(let z=Math.floor(Math.min(a.z,b.z))-10;z<=Math.ceil(Math.max(a.z,b.z))+10;z++)
    for(let x=Math.floor(Math.min(a.x,b.x))-10;x<=Math.ceil(Math.max(a.x,b.x))+10;x++){
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
      const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
      if(d>10)continue;
      const k=key(x,z);
      if((samples.get(k)?.d??11)>d)samples.set(k,{d,h:lerp(a.h,b.h,t)});
    }
  }
  function raw(x,z){
    const u=(x-ox)/(ex-ox)*(meta.width-1),v=(z-oz)/(ez-oz)*(meta.height-1);
    const a=Math.floor(u)+Math.floor(v)*meta.width,b=a+meta.width;
    const h=lerp(lerp(dem[a],dem[a+1],u%1),lerp(dem[b],dem[b+1],u%1),v%1);
    // Lưới độ cao chỉ có phần đất. Dựng thêm nền đáy mô phỏng cho vùng nước.
    let y=h*.18+.63-6.4*(1-smoothstep(h,.01,1.3));
    for(const s of beaches){
      if(Math.abs(x-s.x)>150||Math.abs(z-s.z)>150)continue;
      const w=(x-s.x)*Math.sin(s.yaw)+(z-s.z)*Math.cos(s.yaw);
      const u=(x-s.x)*Math.cos(s.yaw)-(z-s.z)*Math.sin(s.yaw);
      const bank=clamp(1.09-.133*w+.33*Math.sin(u*.076)+.17*Math.sin(u*.16),-6,2.55);
      y=lerp(y,bank,(1-smoothstep(Math.abs(u),75,124))*(1-smoothstep(Math.abs(w),57,94)));
    }
    return y;
  }
  function node(x,z){
    const road=samples.get(key(x,z));
    if(!road)return raw(x,z);
    if(road.d<=4)return road.h;
    return lerp(road.h,raw(x,z),smoothstep(road.d,4,10));
  }
  function interpolate(fn,x,z){
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    const a=fn(i,j),b=fn(i+1,j),c=fn(i,j+1),d=fn(i+1,j+1);
    return u+v<=1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u);
  }
  const distance=(x,z)=>samples.get(key(x,z))?.d??11;
  return {node,distance,height:(x,z)=>interpolate(node,x,z),road:(x,z)=>interpolate(distance,x,z)};
}
