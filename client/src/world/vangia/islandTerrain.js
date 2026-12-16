import { MathUtils } from 'three';
import data from '../../education/van-gia-coast.json' with {type:'json'};

const {lerp,clamp,smoothstep}=MathUtils;
export const BEACHES=data.beaches;
export const ROAD_END=(data.samples.length-1)*data.step;
export const ORIGIN=1450;
export const nearestBeach=s=>Math.abs(s-BEACHES[0].station)<Math.abs(s-BEACHES[1].station)?BEACHES[0]:BEACHES[1];
export const parkingAt=s=>BEACHES.find(b=>Math.abs(b.station-s)<=32);
export const beachZone=s=>1-smoothstep(Math.abs(nearestBeach(s).station-s),76,103);

function sample(arr,index){
  const i=clamp(index,0,arr.length-1),k=Math.floor(i);
  return lerp(arr[k],arr[Math.min(arr.length-1,k+1)],i-k);
}
function filter(values,radius){
  return values.map((_,i)=>{
    let total=0;
    for(let j=-radius;j<=radius;j++)total+=(radius+1-Math.abs(j))*sample(values,i+j);
    return total/(radius+1)**2;
  });
}
// X là lý trình được rút gọn. Dùng độ lệch khỏi dây cung OSM để tạo các khúc cua.
// Hạn chế độ dốc do chiều dài các đoạn đã rút ngắn, đồng thời giữ thung lũng và đỉnh đồi.
const rows=data.samples;
const heights=filter(rows.map(a=>a[2]*.255-.45),3);
const bends=filter(rows.map((p,i)=>{
  const a=rows[Math.max(0,i-6)],b=rows[Math.min(rows.length-1,i+6)];
  const x=(b[0]-a[0])*103600,z=(a[1]-b[1])*110574;
  const deviation=(x*(a[1]-p[1])*110574-z*(p[0]-a[0])*103600)/Math.max(1,Math.hypot(x,z));
  return clamp(deviation*.094,-12,12);
}),4);
for(const arr of [heights,bends]){
  const max=arr===heights ? .43 : 1.55;
  for(let i=1;i<arr.length;i++)arr[i]=clamp(arr[i],arr[i-1]-max,arr[i-1]+max);
}
const elevations=filter(heights,2),curves=filter(bends,2);
const near=filter(rows.map(a=>a[4]),2),far=filter(rows.map(a=>a[5]),2);
export const ridgeAt=(s,outer)=>sample(outer?far:near,s/data.step)*(outer ? .55 : .36);
export const roadZ=s=>sample(curves,s/data.step);
export const roadY=s=>sample(elevations,s/data.step);
export const roadHeading=s=>Math.atan((roadZ(s+2)-roadZ(s-2))/4);
export const road=(s,w=0)=>[ORIGIN+s,roadY(s),roadZ(s)+w];
export function shoreAt(s){
  const beach=nearestBeach(s);
  const departure=sample(beach.shore,22+(s-beach.station)/4)-beach.shore[22];
  return lerp(26,44+departure*.32,beachZone(s));
}
export function sandHeight(s,w){
  const limit=shoreAt(s);
  const top=roadY(s);
  if(w<=7)return top;
  if(w<=limit-9)return lerp(top,-2.83,(w-7)/(limit-16));
  if(w<=limit)return lerp(-2.83,-3.5,(w-limit+9)/9);
  return -3.5-(w-limit)*.23;
}
export const beachPoint=(s,w)=>[ORIGIN+s,sandHeight(s,w),roadZ(s)+w];
export function furniture(){
  const result=[];
  for(const beach of BEACHES){
    const east=beach===BEACHES[1];
    for(let i=-6;i<=6;i++){
      if(i===0 || (east && i%2===0))continue;
      const s=beach.station+i*10+Math.sin(i*8.1)*1.6;
      const w=shoreAt(s)*(.48+.08*Math.cos(i*5));
      result.push({s,w,east});
    }
  }
  return result;
}
export const SHADE=furniture();
export const OBSTACLES=SHADE.flatMap(({s,w})=>[
  {s,w,r:.47}, {s:s-.87,w,r:.93}, {s:s+.87,w,r:.93}
]);
