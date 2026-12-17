// Tái tạo dữ liệu tuyến từ các nguồn đã đóng gói cùng dự án. Không truy cập mạng.
import { readFileSync,writeFileSync } from 'node:fs';
import {shoreDistance} from '../src/world/coast2026.js';
import { lonLatToWorld,METERS_PER_UNIT } from '../src/world/geo.js';
import places from '../src/education/island-places.json' with {type:'json'};
import { default as lines } from '../src/education/island-road-lines.json' with {type:'json'};

const url=name=>new URL('../'+name,import.meta.url);
const meta=JSON.parse(readFileSync(url('public/terrain/vinh-thuc.json')));
const bytes=readFileSync(url('public/terrain/vinh-thuc.f32'));
const grid=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
const mix=(a,b,t)=>a+(b-a)*t;
const round=v=>Math.round(v*100)/100;
const [dx,dy]=lonLatToWorld(meta.east,meta.south).map((n,i)=>
  METERS_PER_UNIT*(n-lonLatToWorld(meta.west,meta.north)[i])/[meta.width-1,meta.height-1][i]);
function elevation([lon,lat],east=0,south=0){
  const u=(lon-meta.west)*3600/meta.spacingArcSeconds+east/dx;
  const v=(meta.north-lat)*3600/meta.spacingArcSeconds+south/dy;
  const x=Math.floor(u), y=Math.floor(v);
  if(x<0||y<0||x+1>=meta.width||y+1>=meta.height)throw Error('Ngoài lưới DEM');
  const row=j=>{
    const k=4*(j*meta.width+x);
    return mix(grid.getFloat32(k,true),grid.getFloat32(k+4,true),u-x);
  };
  return mix(row(y),row(y+1),v-y);
}
const length=(a,b)=>{
  const p=lonLatToWorld(...a),q=lonLatToWorld(...b);
  return METERS_PER_UNIT*Math.hypot(p[0]-q[0],p[1]-q[1]);
};
const routes=lines.roads;
const [port,west,east]=[routes[0],routes[5],routes[2]];
const nearest=(points,p)=>points.reduce((k,a,j)=>length(a,p)<length(points[k],p)?j:k,0);
const beach=(key,station,azimuth,points)=>{
  const {longitude,latitude,name}=places.find(x=>x.poiId==='island-bai-'+key);
  const point=[longitude,latitude];
  // Giao tuyến mép nước quan sát tháng 9 dọc 440 m bờ.
  const [x,z]=lonLatToWorld(...point).map(v=>v*METERS_PER_UNIT);
  const a=azimuth*Math.PI/180;
  const shore=[];
  for(let along=-220;along<=220;along+=10){
    let w=-100;
    while(w<220 && shoreDistance(x+Math.cos(a)*along+Math.sin(a)*w,z-Math.sin(a)*along+Math.cos(a)*w)>0)w++;
    shore.push(w);
  }
  return {key,name,station,point,azimuth,shore,roadIndex:nearest(points,point),height:round(elevation(point))};
};
const hen=beach('ben-hen',168,12,west),dong=beach('dau-dong',388,59,east);
const junction=nearest(west,port[0]),cross=nearest(east,west.at(-1));
if(length(west[junction],port[0])>5 || length(west.at(-1),east[cross])>5)throw Error('Kiểm tra lại hai nút giao OSM');
const samples=[];
function leg(path,from,to){
  const cumulative=[0];
  for(let i=1;i<path.length;i++)cumulative.push(cumulative[i-1]+length(path[i-1],path[i]));
  let j=1;
  for(let s=from;s<=to;s+=4){
    if(s===from && from>0)continue;
    const d=cumulative.at(-1)*(s-from)/(to-from);
    while(j<path.length-1 && cumulative[j]<d)j++;
    const p=path[j-1].map((x,i)=>mix(x,path[j][i],(d-cumulative[j-1])/(cumulative[j]-cumulative[j-1])));
    const ridge=r=>Math.max(...Array.from({length:8},(_,k)=>elevation(p,r*Math.sin(k*.785398),r*Math.cos(k*.785398))));
    samples.push([+p[0].toFixed(6),+p[1].toFixed(6),round(p[2]),round(elevation(p)),round(ridge(160)),round(ridge(480))]);
  }
}
leg([...port].reverse(),0,88);
leg(west.slice(hen.roadIndex,junction+1).reverse(),88,hen.station);
leg([...west.slice(hen.roadIndex),...east.slice(cross+1,dong.roadIndex+1)],hen.station,dong.station);
leg(east.slice(dong.roadIndex),dong.station,680);
const result={shoreSource:'Contains modified Copernicus Sentinel data 2026-09-21',attribution:meta.attribution,roads:'© OpenStreetMap contributors (ODbL)',
  columns:'lon, lat, OSM road surface m, DEM m, DEM peak 160 m, DEM peak 480 m',
  step:4,beaches:[hen,dong],samples};
writeFileSync(url('src/education/van-gia-coast.json'),JSON.stringify(result)+'\n');
console.log(samples.length,'mẫu',hen,dong);
