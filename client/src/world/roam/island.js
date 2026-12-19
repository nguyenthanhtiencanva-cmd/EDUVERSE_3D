import {henRelief} from './henRelief.js';
import {MathUtils} from 'three';
import survey from '../../education/island-roads.json' with {type:'json'};
import {coverAt,shoreDistance,coastalHeight} from '../coast2026.js';
import {lonLatToWorld,ROAM_SCALE,METERS_PER_UNIT} from '../geo.js';
import places from '../../education/island-places.json' with {type:'json'};
import lines from '../../education/island-road-lines.json' with {type:'json'};
import meta from '../../../public/terrain/vinh-thuc.json' with {type:'json'};

const {lerp,clamp,smoothstep}=MathUtils;
export const scale=ROAM_SCALE;
export const metres=METERS_PER_UNIT/scale;
const project=(lon,lat)=>lonLatToWorld(lon,lat).map(v=>v*scale);
export const bounds=[-2250,-900,1600,1120];
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const sites=places.map(p=>{
  const [x,z]=project(p.longitude,p.latitude);
  return {x,z,id:p.poiId.slice(7),name:p.shortName||p.name,kind:p.kind,
    yaw:p.kind==='beach'?(p.poiId.endsWith('hen')?12:59)*Math.PI/180:0};
});
export const beaches=sites.filter(s=>s.kind==='beach');
// Sân tháp và cầu thang ngắn nối với đường hiện có trong mô hình thu nhỏ.
const light=sites.find(s=>s.kind==='lighthouse');
export const terrace={x:light.x+3,z:light.z-8,h:10.22,base:8.08,steps:16,start:-10.2,run:.42,rise:.17,width:2.64,offset:1.65};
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
// Chỉ ghép các nút trùng tọa độ ở độ chính xác lưu trong bản trích.
const junctions=new Map();
for(const [kind,segments] of [['main',lines.roads],['lane',lines.minorRoads],['trail',survey.tracks]]){
  for(const [index,segment] of segments.entries()){
    const line=[];
    Object.assign(line,{kind,index,width:{main:3.25,lane:1.85,trail:.78}[kind]});
    for(const [lon,lat,h] of segment){
      const key=lon+','+lat;
      const [x,z]=project(lon,lat);
      const motor=kind!=='trail';
      const n=(motor&&junctions.get(key))||{x,z,lon,lat,h:Math.max(1.28,h/metres),kind,links:new Map()};
      if(line.at(-1)===n)continue;
      if(motor){
        junctions.set(key,n);
        if(line.length)connect(line.at(-1),n);
      }
      line.push(n);
    }
    paths.push(line);
  }
}
const connected=new Set([paths[0][0]]);
for(const n of connected)for(const b of n.links.keys())connected.add(b);
nodes.push(...connected);
for(const line of paths)line.connected=connected.has(line[0]);
const western=nodes.filter(n=>n.kind==='main').reduce((a,b)=>a.x<b.x?a:b);
west.x=western.x;west.z=western.z;
export const destinations=[port,...beaches,...sites.filter(s=>!beaches.includes(s)&&s!==port),west];
for(const site of destinations){
  const stop=site.kind==='beach'
    ?{x:site.x-19*Math.sin(site.yaw),z:site.z-19*Math.cos(site.yaw)}:site;
  site.stop=closest(stop);
}
export const roads=paths;
// Khoảng còn lại dọc tim đường theo mét địa lý, tách khỏi mét di chuyển của game.
export function remainingMetres(p,line){
  return metres*line.reduce((sum,n,i)=>sum+dist(i?line[i-1]:p,n),0);
}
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
  for(const line of roads){
    let chain=0;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z;
      const segment=dist(a,b);
      for(let z=Math.floor(Math.min(a.z,b.z))-10;z<=Math.ceil(Math.max(a.z,b.z))+10;z++)
      for(let x=Math.floor(Math.min(a.x,b.x))-10;x<=Math.ceil(Math.max(a.x,b.x))+10;x++){
        const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
        if(d>10)continue;
        const k=key(x,z);
        const previous=samples.get(k);
        // Ưu tiên phần đường rộng tại nơi đường mòn hoặc đường nhánh nhập làn.
        if(!previous||previous.d-previous.width>d-line.width)
          samples.set(k,{d,h:lerp(a.h,b.h,t),width:line.width,station:chain+t*segment});
      }
      chain+=segment;
    }
  }
  const hen=beaches.find(s=>s.id==='bai-ben-hen');
  const relief=henRelief(hen,metres);
  function raw(x,z){
    const u=(x-ox)/(ex-ox)*(meta.width-1),v=(z-oz)/(ez-oz)*(meta.height-1);
    const a=Math.floor(u)+Math.floor(v)*meta.width,b=a+meta.width;
    const h=lerp(lerp(dem[a],dem[a+1],u%1),lerp(dem[b],dem[b+1],u%1),v%1);
    // Lưới độ cao chỉ có phần đất. Dựng thêm nền đáy mô phỏng cho vùng nước.
    const d=shoreDistance(x*metres,z*metres);
    if(!Number.isFinite(d))return h/metres+.63-6.4*(1-smoothstep(h,.01,1.3));
    let y=d>0?coastalHeight(h,d)/metres+.63*smoothstep(d,0,15):Math.max(-6,d*.44/metres);
    for(const s of beaches){
      if(Math.abs(x-s.x)>190||Math.abs(z-s.z)>150)continue;
      const w=(x-s.x)*Math.sin(s.yaw)+(z-s.z)*Math.cos(s.yaw);
      const u=(x-s.x)*Math.cos(s.yaw)-(z-s.z)*Math.sin(s.yaw);
      if(s===hen){
        y=relief.level(u,w,d/metres,y);
        continue;
      }
      const bank=clamp(d*(d<0?.32:.15)/metres,-6,2.55);
      y=lerp(y,bank,(1-smoothstep(Math.abs(u),75,124))*(1-smoothstep(Math.abs(w),57,94)));
    }
    return y;
  }
  function baseNode(x,z){
    const road=samples.get(key(x,z));
    if(!road||road.width<1)return raw(x,z);
    const flat=road.width+.45;
    if(road.d<=flat)return road.h;
    return lerp(road.h,raw(x,z),smoothstep(road.d,flat,road.width*3));
  }
  const t=terrace;
  function node(x,z){
    const y=baseNode(x,z);
    const dx=x-t.x,dz=z-t.z;
    if(Math.abs(dx)>13||Math.abs(dz)>10)return y;
    const radial=Math.hypot(dx,dz);
    const pad=lerp(t.h,y,smoothstep(radial,4,8.4));
    const road=samples.get(key(x,z));
    const ground=road?lerp(y,pad,smoothstep(road.d-road.width,.35,2.1)):pad;
    const ramp=clamp((dx-t.start)/t.run,0,t.steps)*t.rise+t.base-.23;
    const edge=Math.max(Math.abs(dz-t.offset)-t.width*.5,t.start-dx,dx-t.start-t.steps*t.run);
    return lerp(Math.min(ground,ramp),ground,smoothstep(edge,0,1.42));
  }
  function height(x,z){
    const y=interpolate(node,x,z);
    const step=(x-t.x-t.start)/t.run;
    if(step<0||step>=t.steps||Math.abs(z-t.z-t.offset)>t.width*.5)return y;
    return Math.max(y,t.base+(1+Math.floor(step))*t.rise);
  }
  function interpolate(fn,x,z){
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    const a=fn(i,j),b=fn(i+1,j),c=fn(i,j+1),d=fn(i+1,j+1);
    return u+v<=1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u);
  }
  const distance=(x,z)=>samples.get(key(x,z))?.d??11;
  const width=(x,z)=>samples.get(key(x,z))?.width??0;
  const clearance=(x,z)=>distance(x,z)+3.25-width(x,z);
  const cover=(x,z)=>coverAt(x*metres,z*metres);
  const station=(x,z)=>samples.get(key(x,z))?.station??0;
  return {node,distance,width,cover,station,height,henShore:relief.shore,road:(x,z)=>interpolate(clearance,x,z)};
}
