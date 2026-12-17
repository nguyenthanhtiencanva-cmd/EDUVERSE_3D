import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {worldToLonLat,lonLatToWorld,METERS_PER_UNIT} from '../src/world/geo.js';
import {coverAt,shoreDistance,coastalHeight} from '../src/world/coast2026.js';
import {sites,roads,route,remainingMetres,port,metres,terrain,dist} from '../src/world/roam/island.js';
import {createJourney,navigate} from '../src/world/roam/journey.js';
import places from '../src/education/island-places.json' with {type:'json'};
import paths from '../src/education/island-roads.json' with {type:'json'};

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const layer=file=>JSON.parse(read('../docs/development-plan/vinh-thuc-2026/du-lieu/'+file));
const report=layer('kiem-tra.json');
test('Bảy địa danh và bảy điểm ở cảng dùng cùng hướng Đông/Nam, tọa độ qua lại không trôi',()=>{
  const features=layer('tiep-can.geojson').features;
  assert.equal(features.length,21);
  assert.equal(new Set(features.map(f=>f.properties.id)).size,21);
  for(const f of features){
    const ll=f.geometry.coordinates;
    const [x,z]=lonLatToWorld(...ll);
    assert.ok(Math.hypot(...worldToLonLat(x,z).map((v,i)=>v-ll[i]))<1e-10);
    if(f.properties.kind==='port_scene'){
      assert.ok(Math.abs(x*METERS_PER_UNIT-port.x*metres-f.properties.xEast_m)<.002);
      assert.ok(Math.abs(z*METERS_PER_UNIT-port.z*metres-f.properties.zSouth_m)<.002);
      assert.ok(['plan_2030','simulation'].includes(f.properties.status));
    }
  }
  for(const p of places){
    const row=report.checks.find(a=>a.poiId===p.poiId);
    assert.deepEqual(row.displayPin,[p.longitude,p.latitude]);
    if(p.kind==='beach')assert.equal(row.anchor,null);
    assert.equal(row.gate,null);
    const site=sites.find(s=>'island-'+s.id===p.poiId);
    assert.equal(Math.round(remainingMetres(port.stop,route(port,site))),row.autoFromPort_m);
    assert.deepEqual(row.parkingGame,[site.stop.lon,site.stop.lat]);
    assert.ok(dist(site,site.stop)>0);
  }
  for(const [name,digest] of Object.entries(report.sha256))
    assert.equal(createHash('sha256').update(read(name)).digest('hex'),digest,name);
});
test('Mép nước vector khớp lưới 10 m, có đất và nước hai phía bãi',()=>{
  for(const f of layer('mep-nuoc.geojson').features){
    for(const ll of f.geometry.coordinates){
      const [x,z]=lonLatToWorld(...ll);
      assert.ok(Math.abs(shoreDistance(x*METERS_PER_UNIT,z*METERS_PER_UNIT))<.1);
    }
  }
  assert.ok(Number.isNaN(shoreDistance(-1e6,1e6)));
  assert.equal(coastalHeight(34,NaN),34);
  assert.equal(coastalHeight(34,-10),0);
  assert.equal(coastalHeight(34,82),34);
  for(const s of sites){
    const cover=coverAt(s.x*metres,s.z*metres);
    assert.ok(cover>=0&&cover<=1);
    if(s.kind!=='beach')continue;
    const distance=t=>shoreDistance(s.x*metres+t*Math.sin(s.yaw),s.z*metres+t*Math.cos(s.yaw));
    assert.ok(distance(-60)>0&&distance(120)<0);
  }
});
test('Tất cả cạnh xe máy thuộc đúng đoạn nguồn, cấm nối tắt tới đường mòn và nhánh rời',()=>{
  const allowed=new Set();
  const key=(a,b)=>a[0]+','+a[1]+'|'+b[0]+','+b[1];
  for(const line of [...paths.roads,...paths.minorRoads]){
    for(let i=1;i<line.length;i++){
      allowed.add(key(line[i-1],line[i]));allowed.add(key(line[i],line[i-1]));
    }
  }
  assert.deepEqual(['main','lane','trail'].map(k=>roads.filter(l=>l.kind===k).length),[12,63,16]);
  assert.equal(roads.filter(l=>l.connected).length,74);
  for(const line of roads)for(const n of line){
    if(line.kind==='trail')assert.equal(n.links.size,0);
    for(const [m,cost] of n.links){
      assert.ok(cost>0&&allowed.has(key([n.lon,n.lat],[m.lon,m.lat])));
      assert.equal(m.links.get(n),cost);
    }
  }
  const alone=roads.find(l=>!l.connected&&l.kind==='lane');
  assert.deepEqual(route(port,{stop:alone[0]}),[]);
  const p=createJourney();
  Object.assign(p.bike,{x:alone[0].x,z:alone[0].z});navigate(p,port);
  assert.equal(p.auto,false);
  const map=createJourney('ban-do');assert.equal(map.paused,true);
});
test('Nền đường thông xe trên toàn bộ 74 đoạn, bao gồm những nhánh ngoài 56 chặng du lịch',()=>{
  const data=read('public/terrain/vinh-thuc.f32');
  const land=terrain(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
  for(const line of roads.filter(l=>l.connected)){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],samples=Math.ceil(dist(a,b)*2);
      for(let j=0;j<=samples;j++){
        const x=a.x+(b.x-a.x)*j/samples,z=a.z+(b.z-a.z)*j/samples;
        assert.ok(land.height(x,z)>.74&&land.road(x,z)<3.8,line.kind+'-'+line.index);
      }
    }
  }
});
