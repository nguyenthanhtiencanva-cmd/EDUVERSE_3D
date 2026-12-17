// Xuất lớp EPSG:4326 từ đúng đồ thị chạy trong game, không ghép thêm lối tắt.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {lonLatToWorld,worldToLonLat,METERS_PER_UNIT} from '../src/world/geo.js';
import {shoreDistance} from '../src/world/coast2026.js';
import {roads,sites,port,dist,metres,scale,route} from '../src/world/roam/island.js';
import {VILLAGE_LANES} from './lib/village-lanes.mjs';
import snapshot from '../src/education/island-roads.json' with {type:'json'};
import places from '../src/education/island-places.json' with {type:'json'};
import stops from '../src/education/van-gia-stops.json' with {type:'json'};

const dir=new URL('../../docs/development-plan/vinh-thuc-2026/du-lieu/',import.meta.url);
mkdirSync(dir,{recursive:true});
const osm='© OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright';
const rights='Hồ sơ dự án, cần kiểm tra quyền trước khi tái sử dụng';
const asOf='2026-12-17';
const save=(name,data)=>writeFileSync(new URL(name,dir),JSON.stringify(data,null,name.endsWith('geojson')?0:2)+'\n');
const geo=(name,features)=>save(name+'.geojson',{type:'FeatureCollection',name,asOf,attribution:osm,features});
const feature=(type,coordinates,properties)=>({type:'Feature',geometry:{type,coordinates},properties});
const point=(xy,p)=>feature('Point',xy,p);
const xy=n=>[n.lon,n.lat];
const toDegrees=(x,z)=>worldToLonLat(x,z).map(v=>+v.toFixed(8));
const length=line=>line.slice(1).reduce((s,n,i)=>s+dist(line[i],n)*metres,0);
const motor=roads.filter(l=>l.kind!=='trail');
const nodes=new Set(motor.flat());
const source='OpenStreetMap';
const segments=roads.map(line=>{
  const local=VILLAGE_LANES.find(l=>l.to.every((v,i)=>v===xy(line.at(-1))[i]));
  const main=line.kind==='main',trail=line.kind==='trail';
  const d=Math.min(...line.map(n=>shoreDistance(n.x*metres,n.z*metres)));
  return feature('LineString',line.map(xy),{
    id:line.kind+'-'+line.index,kind:line.kind,length_m:Math.round(length(line)),
    source:local?local.source:source,snapshot:snapshot.fetched,observedAt:null,rights:local?osm+' + '+rights:osm,
    confidence:local?'partly_interpolated':'mapped',status:'reference',verifiedBy:local?'giáo viên, hướng tuyến':null,
    accuracy_m:null,walk_game:true,motorbike_auto:line.connected,cart_candidate:main&&line.connected,
    real_access:'unknown',bridge:'unknown',min_water_distance_m:Math.round(d),review_water:d<=10,
  });
});
for(const [i,line] of snapshot.ferries.entries()){
  segments.push(feature('LineString',line.map(([x,y])=>[x,y]),{kind:'ferry',id:'ferry-'+i,source,
    rights:osm,snapshot:snapshot.fetched,observedAt:null,status:'route_only',timetable:'unverified',
    motorbike_auto:false,cart_candidate:false,walk_game:false}));
}
geo('giao-thong',segments);
const topology=[];
for(const n of nodes){
  if(n.links.size===2)continue;
  topology.push(point(xy(n),{id:'node-'+n.lon+'-'+n.lat,degree:n.links.size,
    kind:n.links.size===1?'end':'junction',source,rights:osm,snapshot:snapshot.fetched,verified:false}));
}
geo('nut-duong',topology);

const old=JSON.parse(readFileSync(new URL('../doi-chieu.geojson',dir))).features;
const dates={'campus-vinh-trung':'2026-11-14','truong-vinh-thuc':'2026-11-15',
  'bai-ben-hen':'2026-11-18','den-le-ba-duc':'2026-11-18'};
const access=[],checks=[];
for(const p of places){
  const s=sites.find(s=>'island-'+s.id===p.poiId);
  const pin=[p.longitude,p.latitude],stop=xy(s.stop);
  const shift={'bai-dau-dong':220,'bai-ben-hen':25}[s.id]??0;
  const local=!!dates[s.id];
  const previous=old.find(f=>f.properties.poi_id===p.poiId&&f.properties.kind==='game_link');
  const fromPort=route(port,s);
  if(!fromPort.length)throw Error('Không có tuyến đến '+s.name);
  const fields={poiId:p.poiId,name:p.name,observedAt:null,referenceDate:dates[s.id]||snapshot.fetched,
    dateRole:local?'project_confirmation':'snapshot',source:p.source,rights:local?rights:osm,
    verifiedBy:local?'giáo viên, ghim dự án':null,confidence:p.confidence,accuracy_m:null,
    gateVerified:false,shift_m:shift,status:shift?'display_only':'reference',
    namePending:s.kind==='temple'||p.confidence==='osm-unnamed'};
  const gap=Math.round(dist(s,s.stop)*metres);
  access.push(point(pin,{...fields,id:p.poiId,kind:'pin'}),point(stop,{...fields,
    id:p.poiId+'-stop',source:'Đồ thị game từ OSM và chỉ dẫn đường xóm',rights:osm+' + '+rights,
    referenceDate:snapshot.fetched,dateRole:'snapshot',verifiedBy:null,confidence:'simulated',shift_m:0,
    kind:'parking_game',status:'simulation',to_pin_m:gap}));
  checks.push({...fields,anchor:shift?null:pin,displayPin:pin,gate:null,parkingGame:stop,walkStartGame:stop,
    walkTargetGame:pin,airGap_m:gap,autoFromPort_m:Math.round(length(fromPort)),
    removedShortcut_m:previous?.properties.approx_m??0});
}
const [px,pz]=[port.x/scale,port.z/scale];
for(const s of stops.stops){
  const [x,z]=s.position;
  const pin=toDegrees(px+x/METERS_PER_UNIT,pz+z/METERS_PER_UNIT);
  const planned=['vg-nha-ga','vg-ben-tong-hop','vg-kho-bai'].includes(s.id);
  access.push(point(pin,{id:s.id,poiId:'island-cang-van-gia',name:s.title,kind:'port_scene',
    source:'van-gia-stops.json · tọa độ cảnh 1:1',referenceDate:asOf,dateRole:'model_review',observedAt:null,
    rights,confidence:'illustration',accuracy_m:null,verifiedBy:null,status:planned?'plan_2030':'simulation',
    xEast_m:x,zSouth_m:z}));
}
geo('tiep-can',access);
const control=roads.filter(l=>l.connected).flat();
const isolated=motor.filter(l=>!l.connected).map(l=>({
  id:l.kind+'-'+l.index,nearestNode_m:Math.round(Math.min(...l.map(n=>Math.min(...control.map(b=>dist(n,b)))))*metres)
}));
const hashes={};
for(const f of ['src/education/island-roads.json','src/education/island-frame.json','src/education/island-places.json',
  'src/education/island-shore-2026.json','src/education/island-road-lines.json','public/terrain/vinh-thuc.f32']){
  hashes[f]=createHash('sha256').update(readFileSync(new URL('../'+f,import.meta.url))).digest('hex');
}
const stats={asOf,crs:'EPSG:4326',order:['longitude','latitude'],snapshot:snapshot.fetched,
  roads:motor.length,connected:motor.filter(l=>l.connected).length,isolated,
  junctions:topology.filter(f=>f.properties.kind==='junction').length,
  ends:topology.filter(f=>f.properties.kind==='end').length,
  reviewWater:segments.filter(f=>f.properties.review_water).map(f=>f.properties.id),
  metresByType:Object.fromEntries(['main','lane','trail'].map(k=>[k,Math.round(roads.filter(l=>l.kind===k).reduce((a,l)=>a+length(l),0))]))};
save('kiem-tra.json',{...stats,independentControls:0,rmse_m:null,checks,sha256:hashes});
console.log(stats);
